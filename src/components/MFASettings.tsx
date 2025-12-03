import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Shield, ShieldCheck, ShieldOff, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import MFAEnrollment from './MFAEnrollment';

const MFASettings = () => {
  const [hasMFA, setHasMFA] = useState(false);
  const [loading, setLoading] = useState(true);
  const [disabling, setDisabling] = useState(false);
  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      const hasVerified = data?.totp?.some(factor => factor.status === 'verified') ?? false;
      setHasMFA(hasVerified);
    } catch (error) {
      console.error('Error checking MFA status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDisableMFA = async () => {
    setDisabling(true);
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      const verifiedFactor = data?.totp?.find(factor => factor.status === 'verified');
      
      if (verifiedFactor) {
        const { error } = await supabase.auth.mfa.unenroll({
          factorId: verifiedFactor.id
        });
        
        if (error) throw error;
        
        setHasMFA(false);
        toast({
          title: "2FA Disabled",
          description: "Two-factor authentication has been disabled."
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setDisabling(false);
    }
  };

  const handleEnrollComplete = () => {
    setShowEnrollDialog(false);
    setHasMFA(true);
    toast({
      title: "2FA Enabled",
      description: "Two-factor authentication is now active."
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${hasMFA ? 'bg-green-100' : 'bg-amber-100'}`}>
              {hasMFA ? (
                <ShieldCheck className="h-5 w-5 text-green-600" />
              ) : (
                <Shield className="h-5 w-5 text-amber-600" />
              )}
            </div>
            <div>
              <CardTitle className="text-lg">Two-Factor Authentication</CardTitle>
              <CardDescription>
                {hasMFA 
                  ? 'Your account is protected with 2FA' 
                  : 'Add an extra layer of security to your account'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {hasMFA ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-green-600">
                <ShieldCheck className="h-4 w-4" />
                <span>Enabled</span>
              </div>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={handleDisableMFA}
                disabled={disabling}
              >
                {disabling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Disabling...
                  </>
                ) : (
                  <>
                    <ShieldOff className="mr-2 h-4 w-4" />
                    Disable 2FA
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-amber-600">
                <Shield className="h-4 w-4" />
                <span>Not enabled</span>
              </div>
              <Button 
                size="sm"
                onClick={() => setShowEnrollDialog(true)}
              >
                <Shield className="mr-2 h-4 w-4" />
                Enable 2FA
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showEnrollDialog} onOpenChange={setShowEnrollDialog}>
        <DialogContent className="sm:max-w-md p-0 gap-0">
          <MFAEnrollment 
            onComplete={handleEnrollComplete}
            onSkip={() => setShowEnrollDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MFASettings;
