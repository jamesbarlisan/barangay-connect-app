import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Clock, CheckCircle2, AlertCircle, Star, Send, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

interface Complaint {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'resolved';
  category: string;
  location: string;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  submitter_name?: string;
}

interface Response {
  id: string;
  message: string;
  created_at: string;
  responder_id: string;
}

interface Rating {
  rating: number;
  feedback: string | null;
}

const AdminComplaintDetail = () => {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [responses, setResponses] = useState<Response[]>([]);
  const [rating, setRating] = useState<Rating | null>(null);
  const [loading, setLoading] = useState(true);
  const [newResponse, setNewResponse] = useState('');
  const [newStatus, setNewStatus] = useState<'pending' | 'in_progress' | 'resolved'>('pending');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate('/auth?role=admin');
      return;
    }
    if (id) {
      fetchComplaintDetails();
    }
  }, [user, isAdmin, id, navigate]);

  const fetchComplaintDetails = async () => {
    try {
      const { data: complaintData, error: complaintError } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', id)
        .single();

      if (complaintError) throw complaintError;
      
      // Fetch the submitter's profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', complaintData.user_id)
        .maybeSingle();
      
      const complaintWithSubmitter = {
        ...complaintData,
        submitter_name: profileData?.full_name || 'Unknown User'
      };
      setComplaint(complaintWithSubmitter);
      setNewStatus(complaintData.status);

      const { data: responsesData } = await supabase
        .from('responses')
        .select('*')
        .eq('complaint_id', id)
        .order('created_at', { ascending: true });

      setResponses(responsesData || []);

      const { data: ratingData } = await supabase
        .from('ratings')
        .select('*')
        .eq('complaint_id', id)
        .maybeSingle();

      setRating(ratingData);
    } catch (error) {
      console.error('Error fetching complaint:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!complaint) return;
    
    setDeleting(true);
    
    try {
      const { error } = await supabase
        .from('complaints')
        .delete()
        .eq('id', complaint.id);
      
      if (error) throw error;
      
      toast({
        title: "Complaint deleted",
        description: "The complaint has been deleted successfully."
      });
      
      navigate('/admin');
    } catch (error: any) {
      toast({
        title: "Failed to delete complaint",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !complaint || !newResponse.trim()) return;

    setSubmitting(true);

    try {
      const { error: responseError } = await supabase
        .from('responses')
        .insert({
          complaint_id: complaint.id,
          responder_id: user.id,
          message: newResponse
        });

      if (responseError) throw responseError;

      if (newStatus !== complaint.status) {
        const { error: statusError } = await supabase
          .from('complaints')
          .update({ status: newStatus })
          .eq('id', complaint.id);

        if (statusError) throw statusError;
      }

      toast({
        title: "Response sent",
        description: "Your response has been sent to the user."
      });

      setNewResponse('');
      fetchComplaintDetails();
    } catch (error: any) {
      toast({
        title: "Failed to send response",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { color: 'bg-warning text-warning-foreground', icon: Clock },
      in_progress: { color: 'bg-info text-white', icon: AlertCircle },
      resolved: { color: 'bg-success text-white', icon: CheckCircle2 }
    };
    const config = variants[status as keyof typeof variants];
    const Icon = config.icon;
    
    return (
      <Badge className={config.color}>
        <Icon className="h-3 w-3 mr-1" />
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <Skeleton className="h-8 w-32 mb-4" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2 mt-2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Complaint not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex justify-between items-center mb-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/admin')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Dashboard
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={deleting}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Complaint
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Complaint</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this complaint? This action cannot be undone and will remove all associated responses and ratings.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{complaint.title}</CardTitle>
                <CardDescription>
                  Submitted by: <span className="font-medium text-foreground">{complaint.submitter_name}</span> • {complaint.category} • {complaint.location}
                </CardDescription>
              </div>
              {getStatusBadge(complaint.status)}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-muted-foreground">{complaint.description}</p>
            </div>

            {complaint.photo_url && (
              <div>
                <h3 className="font-semibold mb-2">Photo</h3>
                <img
                  src={complaint.photo_url}
                  alt="Complaint"
                  className="w-full max-h-96 object-cover rounded-lg"
                />
              </div>
            )}

            <div className="flex gap-4 text-sm text-muted-foreground">
              <span>Submitted: {new Date(complaint.created_at).toLocaleString()}</span>
              {complaint.updated_at !== complaint.created_at && (
                <span>Updated: {new Date(complaint.updated_at).toLocaleString()}</span>
              )}
            </div>
          </CardContent>
        </Card>

        {responses.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Response History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {responses.map((response) => (
                <div key={response.id} className="border-l-4 border-primary pl-4 py-2">
                  <p className="text-sm text-muted-foreground mb-1">
                    Admin • {new Date(response.created_at).toLocaleString()}
                  </p>
                  <p>{response.message}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Update Complaint</CardTitle>
            <CardDescription>
              Send a response and update the status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitResponse} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={newStatus} 
                  onValueChange={(value) => setNewStatus(value as 'pending' | 'in_progress' | 'resolved')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="response">Response Message</Label>
                <Textarea
                  id="response"
                  placeholder="Provide an update to the user..."
                  value={newResponse}
                  onChange={(e) => setNewResponse(e.target.value)}
                  rows={4}
                  required
                />
              </div>

              <Button type="submit" disabled={submitting || !newResponse.trim()}>
                <Send className="h-4 w-4 mr-2" />
                {submitting ? 'Sending...' : 'Send Response'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {rating && (
          <Card>
            <CardHeader>
              <CardTitle>User Rating</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    className={`h-6 w-6 ${
                      value <= rating.rating
                        ? 'fill-warning text-warning'
                        : 'text-muted-foreground'
                    }`}
                  />
                ))}
              </div>
              {rating.feedback && (
                <p className="text-muted-foreground">{rating.feedback}</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AdminComplaintDetail;
