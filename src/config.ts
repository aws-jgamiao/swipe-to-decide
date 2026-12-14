// Supabase project used for live rooms.
// The publishable key is made to ship inside client apps: it can only do what the
// project's settings and Row Level Security allow. Live rooms use public Realtime
// channels (broadcast + presence) only, so no database tables are needed.
// Override both at build time with EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://twtuuuxtuwjlcszpiznh.supabase.co';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || 'sb_publishable_Co3REg5WzAGCeOn-eUUlqw_UrKZ7dq2';

/** Where the web app is published (used in invite links shared from phones). */
export const WEB_URL = 'https://aws-jgamiao.github.io/swipe-to-decide/';
