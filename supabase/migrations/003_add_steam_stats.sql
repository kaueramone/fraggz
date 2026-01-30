-- Migration: Add Steam stats to profiles
-- Execute this in Supabase SQL Editor

-- Add columns to store Steam stats
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS steam_game_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS steam_hours INTEGER DEFAULT 0;

-- Update RLS policy to allow updating these fields
-- (already covered by existing update policy)
