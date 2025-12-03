-- Add delete policies for complaints table

-- Allow users to delete their own complaints
CREATE POLICY "Users can delete own complaints"
ON public.complaints
FOR DELETE
USING (auth.uid() = user_id);

-- Allow admins to delete any complaint
CREATE POLICY "Admins can delete all complaints"
ON public.complaints
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));