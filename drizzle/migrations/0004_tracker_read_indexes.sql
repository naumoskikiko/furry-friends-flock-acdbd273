CREATE INDEX IF NOT EXISTS idx_tracker_locations_tracker_time ON public.tracker_locations (tracker_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_safe_zones_tracker ON public.safe_zones (tracker_id);
CREATE INDEX IF NOT EXISTS idx_pet_trackers_user ON public.pet_trackers (user_id, created_at DESC);