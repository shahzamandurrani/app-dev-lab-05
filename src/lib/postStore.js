import AsyncStorage from '@react-native-async-storage/async-storage';

// 1. Storage: one key 'posts', a JSON array, oldest first.
const POSTS_KEY = 'posts';

// Helper to save the array to storage so we don't repeat this line everywhere
async function savePosts(posts) {
  await AsyncStorage.setItem(POSTS_KEY, JSON.stringify(posts));
}

export async function getPosts() {
  // Read storage again. Return [] when nothing is saved.
  const json = await AsyncStorage.getItem(POSTS_KEY);
  if (json !== null) {
    return JSON.parse(json);
  }
  return [];
}

// addPost takes a third argument `media` defaulting to null.
export async function addPost(authorEmail, text, media = null) {
  // Read the latest posts list
  const posts = await getPosts();
  
  // Make id from Date.now(), a dash, and four letters of Math.random().toString(36)
  const randomFourLetters = Math.random().toString(36).substring(2, 6);
  const id = `${Date.now()}-${randomFourLetters}`;
  
  const newPost = {
    id,
    authorEmail,
    text,
    media, // Added media field to the post object[cite: 9]
    likes: [],
    createdAt: Date.now(),
  };
  
  // Keep oldest first in the JSON array
  posts.push(newPost);
  
  // Save and return the new list
  await savePosts(posts);
  return posts;
}

export async function toggleLike(postId, email) {
  // Read the latest posts list
  const posts = await getPosts();
  
  const postIndex = posts.findIndex(p => p.id === postId);
  if (postIndex === -1) return posts;
  
  const post = posts[postIndex];
  // Ensure we have a valid array (reads it as post.likes || [])
  const likes = post.likes || [];
  
  // Adds or removes that email, each one only once
  if (likes.includes(email)) {
    post.likes = likes.filter(e => e !== email);
  } else {
    post.likes = [...likes, email];
  }
  
  posts[postIndex] = post;
  
  // Save and return the new list
  await savePosts(posts);
  return posts;
}

export async function deletePost(postId, email) {
  // Read the latest posts list
  const posts = await getPosts();
  
  const postIndex = posts.findIndex(p => p.id === postId);
  if (postIndex === -1) return posts;
  
  const post = posts[postIndex];
  
  // Deletes only if email wrote the post
  if (post.authorEmail !== email) {
    throw new Error('You can only delete your own posts');
  }
  
  posts.splice(postIndex, 1);
  
  // Save and return the new list
  await savePosts(posts);
  return posts;
}