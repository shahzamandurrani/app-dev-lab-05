import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  FlatList,
  Alert,
  Keyboard,
  ImageBackground,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { getUsers } from '../lib/userStore';
import { getPosts, addPost, toggleLike, deletePost } from '../lib/postStore';
import { IMAGES } from '../assets';
import { COLORS, FONTS, FONT_WEIGHTS, SPACING } from '../theme';

function formatTime(createdAt) {
  const diffInSeconds = Math.floor((Date.now() - createdAt) / 1000);
  if (diffInSeconds < 60) return 'just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d`;
  return new Date(createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function FeedScreen() {
  const { user } = useAuth();
  
  const [text, setText] = useState('');
  const [media, setMedia] = useState(null); // Holds the selected photo object
  const [error, setError] = useState('');
  const [posts, setPosts] = useState([]);
  const [usersMap, setUsersMap] = useState({});

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const allPosts = await getPosts();
      setPosts(allPosts.sort((a, b) => b.createdAt - a.createdAt));

      const allUsers = await getUsers();
      const uMap = {};
      allUsers.forEach((u) => {
        uMap[u.email] = u;
      });
      setUsersMap(uMap);
    } catch (err) {
      console.error('Error loading feed data', err);
    }
  };

const handlePickMedia = async () => {
    try {
      // Open the phone's gallery[cite: 8]
      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
      
      // Safety check: ensure result exists before checking its properties to prevent Jest mock crashes
      if (!result || result.didCancel || result.errorCode) return;
      
      if (result.assets && result.assets.length > 0) {
        setMedia(result.assets[0]);
      }
    } catch (error) {
      console.log('Gallery error:', error);
    }
  };

  const handlePost = async () => {
    const trimmed = text.trim();
    
    // A post needs text OR a photo, so posting with neither prints an error
    if (!trimmed && !media) {
      setError('Write something or pick a photo before you post');
      return;
    }
    
    setError('');
    
    try {
      await addPost(user.email, trimmed, media); // Pass the photo as the third argument
      
      // Posting clears the text and the photo together
      setText('');
      setMedia(null);
      Keyboard.dismiss();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLike = async (postId) => {
    try {
      await toggleLike(postId, user.email);
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = (postId) => {
    Alert.alert('Delete post?', '', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive', 
        onPress: async () => {
          try {
            await deletePost(postId, user.email);
            await loadData();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        }
      }
    ]);
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <Text style={styles.screenTitle}>Feed</Text>
      
      <TextInput
        style={styles.input}
        placeholder="What's on your mind?"
        placeholderTextColor={COLORS.textMuted}
        multiline
        maxLength={280}
        value={text}
        onChangeText={(val) => {
          setText(val);
          if (error) setError('');
        }}
        testID="feed-input"
        textAlignVertical="top"
      />
      
      <Text style={styles.counter} testID="feed-count">
        {text.length}/280
      </Text>

      {/* Button opens gallery, height 48, radius 10, border 1.5, primary color*/}
      <Pressable 
        style={styles.pickMediaButton} 
        onPress={handlePickMedia} 
        testID="feed-pick-media"
      >
        <Text style={styles.pickMediaText}>
          {media ? 'Change photo' : '+ Add photo'} 
        </Text>
      </Pressable>

      {/* Show the preview of the chosen photo, and a button to remove it*/}
      {media && (
        <View style={styles.previewContainer}>
          <Image 
            source={{ uri: media.uri }} 
            style={styles.previewImage} 
            resizeMode="cover" 
          />
          <Pressable 
            style={styles.removeMediaButton} 
            onPress={() => setMedia(null)} 
            testID="feed-media-remove"
          >
            <Text style={styles.removeMediaText}>Remove photo</Text>
          </Pressable>
        </View>
      )}
      
      {!!error && (
        <Text style={styles.error} testID="feed-error">
          {error}
        </Text>
      )}
      
      <Pressable 
        style={styles.postButton} 
        onPress={handlePost} 
        testID="feed-post"
      >
        <Text style={styles.postButtonText}>Post</Text>
      </Pressable>
    </View>
  );

  const renderItem = ({ item }) => {
    const likes = item.likes || [];
    const isLiked = likes.includes(user.email);
    const isOwnPost = item.authorEmail === user.email;
    
    let authorUser = usersMap[item.authorEmail];
    if (isOwnPost) authorUser = user; 
    const displayName = authorUser?.name ? authorUser.name : item.authorEmail;

    return (
      <View style={styles.card} testID={`post-${item.id}`}>
        <View style={styles.cardHeader}>
          <Avatar user={authorUser} size={40} />
          <View style={styles.authorInfo}>
            <Text style={styles.authorName}>{displayName}</Text>
            <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
          </View>
        </View>

        {!!item.text && (
          <Text style={styles.postText} testID="post-text">
            {item.text}
          </Text>
        )}

        {/* Render the photo under the text, 100% width, height 220, radius 10, cover */}
        {item.media && (
          <Image 
            source={{ uri: item.media.uri }} 
            style={styles.postMedia} 
            resizeMode="cover" 
          />
        )}

        <View style={styles.cardFooter}>
          <Pressable 
            style={styles.likeRow} 
            onPress={() => handleLike(item.id)}
            testID={`post-like-${item.id}`}
          >
            <Text style={[styles.heart, { color: isLiked ? COLORS.primary : '#626262' }]}>
              {isLiked ? '\u2665\uFE0E' : '\u2661\uFE0E'}
            </Text>
            <Text 
              style={[styles.likeText, { color: isLiked ? COLORS.primary : '#626262' }]}
              testID={`post-likes-${item.id}`}
            >
              {likes.length} {likes.length === 1 ? 'like' : 'likes'}
            </Text>
          </Pressable>

          {isOwnPost && (
            <Pressable 
              onPress={() => handleDelete(item.id)}
              testID={`post-delete-${item.id}`}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <ImageBackground 
      source={IMAGES.bg} 
      style={styles.background} 
      resizeMode="cover"
      testID="feed-screen"
    >
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText} testID="feed-empty">
              No posts yet. Be the first to share something.
            </Text>
          }
        />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: COLORS.white },
  safeArea: { flex: 1 },
  listContent: { paddingHorizontal: 30, paddingVertical: 30, flexGrow: 1 },
  headerContainer: { marginBottom: SPACING.section },
  screenTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: COLORS.primary,
    fontFamily: FONTS.primary,
    textAlign: 'center',
    marginBottom: SPACING.section,
  },
  input: {
    height: 120,
    backgroundColor: '#F1F4FF', 
    borderRadius: 10,
    padding: 16,
    fontFamily: FONTS.primary,
    color: COLORS.text,
    fontSize: 16,
  },
  counter: {
    alignSelf: 'flex-end',
    fontSize: 12,
    color: '#626262',
    fontFamily: FONTS.primary,
    marginTop: 4,
    marginBottom: 12,
  },
  pickMediaButton: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickMediaText: {
    color: COLORS.primary,
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.semiBold,
    fontSize: 16,
  },
  previewContainer: {
    marginBottom: 12,
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    marginBottom: 8,
  },
  removeMediaButton: {
    alignSelf: 'center',
    padding: 8,
  },
  removeMediaText: {
    color: '#D93025',
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.medium,
  },
  error: {
    color: '#D93025',
    fontSize: 14,
    fontFamily: FONTS.primary,
    marginTop: 4,
  },
  postButton: {
    height: 60,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  postButtonText: {
    color: COLORS.white,
    fontSize: 20,
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.semiBold,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontFamily: FONTS.primary,
    marginTop: SPACING.section,
  },
  card: {
    backgroundColor: '#F1F4FF',
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  authorInfo: { marginLeft: 10 },
  authorName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: FONTS.primary,
  },
  time: {
    fontSize: 12,
    color: '#626262',
    fontFamily: FONTS.primary,
  },
  postText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#000000',
    fontFamily: FONTS.primary,
    marginBottom: 12,
  },
  postMedia: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E6E9F5',
    paddingTop: 12,
  },
  likeRow: { flexDirection: 'row', alignItems: 'center' },
  heart: {
    fontSize: 20,
    marginRight: 6,
    includeFontPadding: false, 
  },
  likeText: {
    fontSize: 14,
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.medium,
  },
  deleteText: {
    color: '#D93025',
    fontSize: 14,
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.semiBold,
  },
});