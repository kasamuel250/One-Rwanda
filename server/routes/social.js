const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');
const { emitToUser } = require('../socket');
const router = express.Router();

router.use(protect);

const MAX_MEDIA_CHARS = 9 * 1024 * 1024; // ~9MB base64 payload guard

// Creates an in-app notification (best-effort; never blocks the main action).
const notify = async ({ userId, actorId, actorName, actorAvatar, type, entityId, message, link }) => {
  try {
    if (!userId || String(userId) === String(actorId)) return;
    const { data, error } = await supabase.from('notifications').insert({
      user_id: String(userId),
      actor_id: actorId != null ? String(actorId) : null,
      actor_name: actorName || null,
      actor_avatar: actorAvatar || null,
      type,
      entity_id: entityId != null ? String(entityId) : null,
      message: message || null,
      link: link || null,
      read: false,
    }).select().single();
    if (!error && data) {
      emitToUser(userId, 'notify', { notification: Array.isArray(data) ? data[0] : data });
    }
  } catch (_) {}
};

// GET /api/social/posts?type=feed|reel|all&userId=<id>&q=<search>&limit=30
router.get('/posts', async (req, res) => {
  try {
    const { type = 'all', userId, q } = req.query;
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);

    let query = supabase
      .from('social_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (type === 'feed') query = query.in('post_type', ['text', 'image']);
    else if (type === 'reel') query = query.eq('post_type', 'reel');
    if (userId) query = query.eq('user_id', String(userId));
    if (q && q.trim()) query = query.ilike('caption', `%${q.trim()}%`);

    const { data, error } = await query;
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/social/posts/:id
router.get('/posts/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('social_posts')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) return res.status(500).json({ message: error.message });
    if (!data) return res.status(404).json({ message: 'Post not found' });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/social/posts  { post_type, caption, media_data, media_type }
router.post('/posts', async (req, res) => {
  try {
    const { post_type, caption, media_data, media_type } = req.body;
    const user = req.user;
    const type = ['text', 'image', 'reel'].includes(post_type) ? post_type : 'text';

    if (type === 'text' && !(caption && caption.trim())) {
      return res.status(400).json({ message: 'Caption is required for a text post' });
    }
    if (type !== 'text' && !media_data) {
      return res.status(400).json({ message: 'Media file is required' });
    }
    if (media_data && media_data.length > MAX_MEDIA_CHARS) {
      return res.status(413).json({ message: 'File is too large. Please choose a smaller image/video.' });
    }

    const { data, error } = await supabase.from('social_posts').insert({
      user_id: String(user.id),
      author_name: user.name || 'Citizen',
      author_avatar: user.avatar || null,
      author_role: user.role || 'citizen',
      post_type: type,
      caption: (caption || '').trim(),
      media_data: media_data || null,
      media_type: media_type || null,
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
    });

    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(Array.isArray(data) ? data[0] : data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/social/posts/:id  (owner only)
router.delete('/posts/:id', async (req, res) => {
  try {
    const { data: post } = await supabase
      .from('social_posts')
      .select('user_id')
      .eq('id', req.params.id)
      .maybeSingle();
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const isOwner = String(post.user_id) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Not allowed' });

    await supabase.from('social_comments').delete().eq('post_id', req.params.id);
    await supabase.from('social_likes').delete().eq('post_id', req.params.id);
    await supabase.from('social_posts').delete().eq('id', req.params.id);
    res.json({ message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/social/posts/:id/like  → toggle like
router.post('/posts/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = String(req.user.id);

    const { data: existing } = await supabase
      .from('social_likes')
      .select('id')
      .eq('post_id', id)
      .eq('user_id', userId)
      .maybeSingle();

    const { data: post } = await supabase
      .from('social_posts')
      .select('likes_count,user_id')
      .eq('id', id)
      .maybeSingle();
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const current = post.likes_count || 0;

    if (existing) {
      await supabase.from('social_likes').delete().eq('id', existing.id);
      const next = Math.max(0, current - 1);
      await supabase.from('social_posts').update({ likes_count: next }).eq('id', id);
      return res.json({ liked: false, likes: next });
    }

    await supabase.from('social_likes').insert({ post_id: id, user_id: userId });
    const next = current + 1;
    await supabase.from('social_posts').update({ likes_count: next }).eq('id', id);

    await notify({
      userId: post.user_id,
      actorId: userId,
      actorName: req.user.name,
      actorAvatar: req.user.avatar,
      type: 'like',
      entityId: id,
      message: `${req.user.name || 'Someone'} liked your post`,
      link: '/social/feed',
    });

    res.json({ liked: true, likes: next });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/social/posts/:id/comments
router.get('/posts/:id/comments', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('social_comments')
      .select('*')
      .eq('post_id', req.params.id)
      .order('created_at', { ascending: true });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/social/posts/:id/comments  { text }
router.post('/posts/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text required' });

    const { data: post } = await supabase
      .from('social_posts')
      .select('comments_count,user_id')
      .eq('id', id)
      .maybeSingle();
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const { data, error } = await supabase.from('social_comments').insert({
      post_id: id,
      user_id: String(req.user.id),
      author_name: req.user.name || 'Citizen',
      author_avatar: req.user.avatar || null,
      text: text.trim(),
    });
    if (error) return res.status(500).json({ message: error.message });

    await supabase
      .from('social_posts')
      .update({ comments_count: (post.comments_count || 0) + 1 })
      .eq('id', id);

    await notify({
      userId: post.user_id,
      actorId: req.user.id,
      actorName: req.user.name,
      actorAvatar: req.user.avatar,
      type: 'comment',
      entityId: id,
      message: `${req.user.name || 'Someone'} commented: "${text.trim().slice(0, 60)}"`,
      link: '/social/feed',
    });

    res.status(201).json(Array.isArray(data) ? data[0] : data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/social/posts/:id/share  → count + notify owner
router.post('/posts/:id/share', async (req, res) => {
  try {
    const { id } = req.params;
    const { data: post } = await supabase
      .from('social_posts')
      .select('shares_count,user_id')
      .eq('id', id)
      .maybeSingle();
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const next = (post.shares_count || 0) + 1;
    await supabase.from('social_posts').update({ shares_count: next }).eq('id', id);

    await notify({
      userId: post.user_id,
      actorId: req.user.id,
      actorName: req.user.name,
      actorAvatar: req.user.avatar,
      type: 'share',
      entityId: id,
      message: `${req.user.name || 'Someone'} shared your post`,
      link: '/social/feed',
    });

    res.json({ shares: next, link: `/social/post/${id}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/social/users/:userId/posts
router.get('/users/:userId/posts', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('social_posts')
      .select('*')
      .eq('user_id', String(req.params.userId))
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/social/likes/:userId  → post ids the user liked (for heart state)
router.get('/likes/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('social_likes')
      .select('post_id')
      .eq('user_id', String(req.params.userId));
    if (error) return res.status(500).json({ message: error.message });
    res.json((data || []).map((r) => r.post_id));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
