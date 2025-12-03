import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Users, FileText, MessageSquare, Star, CheckCircle } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Barangay Complaint & Feedback Portal
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-8">
            Your voice matters. Report issues, track progress, and help improve our community together.
          </p>
          
          <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
            <Card className="cursor-pointer hover:shadow-lg transition-all hover:scale-105" onClick={() => navigate('/auth?role=user')}>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary/10">
                  <Users className="h-8 w-8 text-secondary" />
                </div>
                <CardTitle className="text-xl">Resident Portal</CardTitle>
                <CardDescription>Submit and track your complaints</CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button className="w-full" size="lg">
                  Sign In as Resident
                </Button>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-all hover:scale-105" onClick={() => navigate('/auth?role=admin')}>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-xl">Administrator</CardTitle>
                <CardDescription>Manage and respond to complaints</CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button variant="outline" className="w-full" size="lg">
                  Administrator Login
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg">Report Issue</CardTitle>
            </CardHeader>
            <CardContent className="text-center text-sm text-muted-foreground">
              Submit a complaint with description and optional photo
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-info/10">
                <CheckCircle className="h-6 w-6 text-info" />
              </div>
              <CardTitle className="text-lg">Track Status</CardTitle>
            </CardHeader>
            <CardContent className="text-center text-sm text-muted-foreground">
              Monitor if your report is pending, in progress, or resolved
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10">
                <MessageSquare className="h-6 w-6 text-secondary" />
              </div>
              <CardTitle className="text-lg">Get Updates</CardTitle>
            </CardHeader>
            <CardContent className="text-center text-sm text-muted-foreground">
              Receive responses and updates from barangay staff
            </CardContent>
          </Card>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-16 py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>© 2025 Barangay Complaint Portal. Building better communities together.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
