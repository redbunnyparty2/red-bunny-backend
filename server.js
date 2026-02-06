const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Supabase configuration
const SUPABASE_URL = 'https://aixagajccsyyfajfrzaa.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpeGFnYWpjY3N5eWZhamZyemFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTk1MjEsImV4cCI6MjA4NTE5NTUyMX0.Ev9dU_5nJt8WFM8FYU9f4PEzFip13Gd0YeJBt5usOmo';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: '🐰 Red Bunny Dating API is running!',
    version: '1.0.0',
    features: ['matching', 'chat', 'ton-payments'],
    timestamp: new Date().toISOString()
  });
});

// ==================== USERS ====================

// Get users
app.get('/api/users', async (req, res) => {
  try {
    const { telegram_id, id, gender, limit } = req.query;
    let query = supabase.from('users').select('*');
    
    if (telegram_id) query = query.eq('telegram_id', telegram_id);
    if (id) query = query.eq('id', id);
    if (gender) query = query.eq('gender', gender);
    if (limit) query = query.limit(parseInt(limit));
    
    const { data, error } = await query;
    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create user
app.post('/api/users', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert([req.body])
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user
app.patch('/api/users/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update(req.body)
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== PHOTOS ====================

app.get('/api/photos', async (req, res) => {
  try {
    const { user_id, is_primary, limit } = req.query;
    let query = supabase.from('photos').select('*');
    
    if (user_id) query = query.eq('user_id', user_id);
    if (is_primary !== undefined) query = query.eq('is_primary', is_primary === 'true');
    if (limit) query = query.limit(parseInt(limit));
    
    query = query.order('position', { ascending: true });
    
    const { data, error } = await query;
    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/photos', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('photos')
      .insert([req.body])
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/photos/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('photos')
      .delete()
      .eq('id', req.params.id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== CHECK-INS ====================

app.get('/api/checkins', async (req, res) => {
  try {
    const { user_id, is_active, exclude_user } = req.query;
    let query = supabase.from('checkins').select('*, users(*)');
    
    if (user_id) query = query.eq('user_id', user_id);
    if (exclude_user) query = query.neq('user_id', exclude_user);
    if (is_active !== undefined) query = query.eq('is_active', is_active === 'true');
    
    const { data, error } = await query;
    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/checkins', async (req, res) => {
  try {
    // Deactivate previous check-ins for this user
    await supabase
      .from('checkins')
      .update({ is_active: false })
      .eq('user_id', req.body.user_id);
    
    // Create new check-in
    const { data, error } = await supabase
      .from('checkins')
      .insert([{ ...req.body, is_active: true }])
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/checkins/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('checkins')
      .update(req.body)
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== MATCHES ====================

app.get('/api/matches', async (req, res) => {
  try {
    const { user_id } = req.query;
    
    if (!user_id) {
      return res.status(400).json({ error: 'user_id required' });
    }
    
    // Get matches where user is either user1 or user2 and both swiped right
    const { data, error } = await supabase
      .from('matches')
      .select('*, user1:user1_id(*), user2:user2_id(*)')
      .or(`user1_id.eq.${user_id},user2_id.eq.${user_id}`)
      .eq('is_match', true);
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/matches', async (req, res) => {
  try {
    const { user1_id, user2_id, liked } = req.body;
    
    // Check if reverse match exists
    const { data: existing } = await supabase
      .from('matches')
      .select('*')
      .eq('user1_id', user2_id)
      .eq('user2_id', user1_id)
      .single();
    
    let isMatch = false;
    
    if (existing && existing.liked && liked) {
      // It's a match!
      isMatch = true;
      
      // Update both records
      await supabase
        .from('matches')
        .update({ is_match: true })
        .eq('id', existing.id);
    }
    
    // Create or update current user's swipe
    const { data, error } = await supabase
      .from('matches')
      .upsert([{
        user1_id,
        user2_id,
        liked,
        is_match: isMatch
      }], {
        onConflict: 'user1_id,user2_id'
      })
      .select();
    
    if (error) throw error;
    res.json({ ...data[0], new_match: isMatch });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== MESSAGES ====================

app.get('/api/messages', async (req, res) => {
  try {
    const { match_id, user1_id, user2_id, limit = 50 } = req.query;
    
    let query = supabase
      .from('messages')
      .select('*, sender:sender_id(id,name,gender)');
    
    if (match_id) {
      query = query.eq('match_id', match_id);
    } else if (user1_id && user2_id) {
      // Get messages between two users
      query = query.or(`and(sender_id.eq.${user1_id},receiver_id.eq.${user2_id}),and(sender_id.eq.${user2_id},receiver_id.eq.${user1_id})`);
    }
    
    query = query
      .order('created_at', { ascending: true })
      .limit(parseInt(limit));
    
    const { data, error } = await query;
    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const { sender_id, receiver_id, message } = req.body;
    
    // Check if sender is female (can message anyone) or if they have a match
    const { data: sender } = await supabase
      .from('users')
      .select('gender')
      .eq('id', sender_id)
      .single();
    
    if (sender.gender !== 'female') {
      // Check if they have a match
      const { data: match } = await supabase
        .from('matches')
        .select('*')
        .or(`and(user1_id.eq.${sender_id},user2_id.eq.${receiver_id}),and(user1_id.eq.${receiver_id},user2_id.eq.${sender_id})`)
        .eq('is_match', true)
        .single();
      
      if (!match) {
        return res.status(403).json({ error: 'Must match before messaging' });
      }
    }
    
    const { data, error } = await supabase
      .from('messages')
      .insert([{
        sender_id,
        receiver_id,
        message,
        is_read: false
      }])
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/messages/:id/read', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== DRINK ORDERS (TON PAYMENTS) ====================

app.get('/api/drink-orders', async (req, res) => {
  try {
    const { sender_id, receiver_id, status } = req.query;
    let query = supabase
      .from('drink_orders')
      .select('*, sender:sender_id(*), receiver:receiver_id(*)');
    
    if (sender_id) query = query.eq('sender_id', sender_id);
    if (receiver_id) query = query.eq('receiver_id', receiver_id);
    if (status) query = query.eq('status', status);
    
    query = query.order('created_at', { ascending: false });
    
    const { data, error } = await query;
    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/drink-orders', async (req, res) => {
  try {
    const { sender_id, receiver_id, drink_type, amount_ton, transaction_hash } = req.body;
    
    const { data, error } = await supabase
      .from('drink_orders')
      .insert([{
        sender_id,
        receiver_id,
        drink_type,
        amount_ton,
        transaction_hash,
        status: 'pending'
      }])
      .select();
    
    if (error) throw error;
    
    // Create notification message
    await supabase
      .from('messages')
      .insert([{
        sender_id,
        receiver_id,
        message: `🍹 Sent you a ${drink_type}!`,
        is_system: true
      }]);
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/drink-orders/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('drink_orders')
      .update(req.body)
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== STATS & ADMIN ====================

app.get('/api/stats', async (req, res) => {
  try {
    const [users, checkins, matches, orders] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase.from('checkins').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('matches').select('id', { count: 'exact', head: true }).eq('is_match', true),
      supabase.from('drink_orders').select('id, amount_ton', { count: 'exact' })
    ]);
    
    const totalRevenue = orders.data?.reduce((sum, order) => sum + (order.amount_ton || 0), 0) || 0;
    
    res.json({
      total_users: users.count || 0,
      active_checkins: checkins.count || 0,
      total_matches: matches.count || 0,
      total_orders: orders.count || 0,
      total_revenue_ton: totalRevenue
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🐰 Red Bunny Dating API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/`);
});
