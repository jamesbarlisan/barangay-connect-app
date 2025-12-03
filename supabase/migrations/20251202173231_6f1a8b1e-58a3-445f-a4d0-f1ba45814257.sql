-- Create storage bucket for complaint photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaints', 'complaints', true);

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload complaint photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'complaints');

-- Allow public read access to complaint photos
CREATE POLICY "Anyone can view complaint photos"
ON storage.objects
FOR SELECT
USING (bucket_id = 'complaints');

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete their own complaint photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'complaints' AND auth.uid()::text = (storage.foldername(name))[1]);