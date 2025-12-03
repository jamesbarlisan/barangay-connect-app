import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Clock, CheckCircle2, AlertCircle, Star, Edit, Trash2 } from 'lucide-react';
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

const ComplaintDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [responses, setResponses] = useState<Response[]>([]);
  const [rating, setRating] = useState<Rating | null>(null);
  const [loading, setLoading] = useState(true);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingFeedback, setRatingFeedback] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user && id) {
      fetchComplaintDetails();
    }
  }, [user, id]);

  const fetchComplaintDetails = async () => {
    try {
      const { data: complaintData, error: complaintError } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', id)
        .single();

      if (complaintError) throw complaintError;
      setComplaint(complaintData);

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
        .eq('user_id', user?.id)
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
        description: "Your complaint has been deleted successfully."
      });
      
      navigate('/dashboard');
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

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !complaint) return;

    setSubmittingRating(true);

    try {
      const { error } = await supabase
        .from('ratings')
        .insert({
          complaint_id: complaint.id,
          user_id: user.id,
          rating: ratingValue,
          feedback: ratingFeedback || null
        });

      if (error) throw error;

      toast({
        title: "Rating submitted",
        description: "Thank you for your feedback!"
      });

      fetchComplaintDetails();
    } catch (error: any) {
      toast({
        title: "Failed to submit rating",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSubmittingRating(false);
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
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          
          {complaint.status === 'pending' && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(`/submit-complaint?edit=${complaint.id}`)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Complaint</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this complaint? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{complaint.title}</CardTitle>
                <CardDescription>
                  {complaint.category} • {complaint.location}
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
              <CardTitle>Updates & Responses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {responses.map((response) => (
                <div key={response.id} className="border-l-4 border-primary pl-4 py-2">
                  <p className="text-sm text-muted-foreground mb-1">
                    {new Date(response.created_at).toLocaleString()}
                  </p>
                  <p>{response.message}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {complaint.status === 'resolved' && !rating && (
          <Card>
            <CardHeader>
              <CardTitle>Rate This Service</CardTitle>
              <CardDescription>
                Help us improve by rating the resolution of your complaint
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRatingSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Rating</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRatingValue(value)}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`h-8 w-8 ${
                            value <= ratingValue
                              ? 'fill-warning text-warning'
                              : 'text-muted-foreground'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="feedback">Additional Feedback (Optional)</Label>
                  <Textarea
                    id="feedback"
                    placeholder="Share your experience..."
                    value={ratingFeedback}
                    onChange={(e) => setRatingFeedback(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button type="submit" disabled={ratingValue === 0 || submittingRating}>
                  {submittingRating ? 'Submitting...' : 'Submit Rating'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {rating && (
          <Card>
            <CardHeader>
              <CardTitle>Your Rating</CardTitle>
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

export default ComplaintDetail;
