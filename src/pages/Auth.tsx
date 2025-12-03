import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Users } from 'lucide-react';
import MFAEnrollment from '@/components/MFAEnrollment';
import MFAVerification from '@/components/MFAVerification';

type AuthStep = 'credentials' | 'mfa-verify' | 'mfa-enroll';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [authStep, setAuthStep] = useState<AuthStep>('credentials');
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const isAdminAuth = roleParam === 'admin';

  const checkMFAStatus = async () => {
    const { data: factorsData } = await supabase.auth.mfa.listFactors();
    const hasVerifiedFactor = factorsData?.totp?.some(factor => factor.status === 'verified');
    
    if (hasVerifiedFactor) {
      // User has MFA enabled, need to verify
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.currentLevel === 'aal1' && aalData?.nextLevel === 'aal2') {
        setAuthStep('mfa-verify');
        return false;
      }
    } else {
      // User doesn't have MFA, prompt to enroll
      setAuthStep('mfa-enroll');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (!error) {
        // Check MFA status after successful login
        const canProceed = await checkMFAStatus();
        if (canProceed) {
          navigate(isAdminAuth ? '/admin' : '/dashboard');
        }
      }
    } else {
      const { error } = await signUp(email, password, fullName);
      if (!error) {
        setIsLogin(true);
      }
    }

    setLoading(false);
  };

  const handleMFAVerified = () => {
    navigate(isAdminAuth ? '/admin' : '/dashboard');
  };

  const handleMFAEnrolled = () => {
    navigate(isAdminAuth ? '/admin' : '/dashboard');
  };

  const handleMFACancel = async () => {
    await supabase.auth.signOut();
    setAuthStep('credentials');
  };

  const handleMFASkip = () => {
    navigate(isAdminAuth ? '/admin' : '/dashboard');
  };

  if (authStep === 'mfa-verify') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <MFAVerification 
          onVerified={handleMFAVerified} 
          onCancel={handleMFACancel}
        />
      </div>
    );
  }

  if (authStep === 'mfa-enroll') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <MFAEnrollment 
          onComplete={handleMFAEnrolled}
          onSkip={handleMFASkip}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-center mb-4">
            {isAdminAuth ? (
              <div className="flex items-center gap-2 text-primary">
                <Shield className="h-8 w-8" />
                <span className="text-2xl font-bold">Administrator</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-secondary">
                <Users className="h-8 w-8" />
                <span className="text-2xl font-bold">Resident Portal</span>
              </div>
            )}
          </div>
          <CardTitle className="text-2xl text-center">
            {isLogin ? 'Sign In' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-center">
            {isLogin 
              ? `Sign in to your ${isAdminAuth ? 'administrator' : 'resident'} account` 
              : 'Create a new account to get started'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Juan Dela Cruz"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="juan@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <Button 
              type="submit" 
              className="w-full"
              disabled={loading}
            >
              {loading ? 'Loading...' : isLogin ? 'Sign In' : 'Sign Up'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary hover:underline"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to home
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
