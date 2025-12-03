import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Shield, Copy, Check, Loader2 } from 'lucide-react';

interface MFAEnrollmentProps {
  onComplete: () => void;
  onSkip?: () => void;
}

const MFAEnrollment = ({ onComplete, onSkip }: MFAEnrollmentProps) => {
  const [qrCode, setQrCode] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [factorId, setFactorId] = useState<string>('');
  const [verifyCode, setVerifyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(true);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    enrollMFA();
  }, []);

  const enrollMFA = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Barangay Portal Auth'
      });

      if (error) throw error;

      if (data) {
        setQrCode(data.totp.qr_code);
        setSecret(data.totp.secret);
        setFactorId(data.id);
        setEnrolling(false);
      }
    } catch (error: any) {
      toast({
        title: "Error setting up 2FA",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const copySecret = async () => {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied!",
      description: "Secret key copied to clipboard"
    });
  };

  const verifyAndComplete = async () => {
    if (verifyCode.length !== 6) {
      toast({
        title: "Invalid code",
        description: "Please enter a 6-digit code",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      });

      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: verifyCode
      });

      if (verifyError) throw verifyError;

      toast({
        title: "2FA Enabled!",
        description: "Two-factor authentication has been set up successfully."
      });
      
      onComplete();
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (enrolling) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-center mb-2">
          <div className="p-3 rounded-full bg-primary/10">
            <Shield className="h-8 w-8 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl text-center">Set Up 2FA</CardTitle>
        <CardDescription className="text-center">
          Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {qrCode && (
          <div className="flex justify-center">
            <div className="p-4 bg-white rounded-lg shadow-inner">
              <img src={qrCode} alt="QR Code for 2FA" className="w-48 h-48" />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">
            Or enter this secret key manually:
          </Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 p-2 bg-muted rounded text-xs font-mono break-all">
              {secret}
            </code>
            <Button
              variant="outline"
              size="icon"
              onClick={copySecret}
              className="shrink-0"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="verifyCode">Enter verification code</Label>
          <Input
            id="verifyCode"
            type="text"
            inputMode="numeric"
            placeholder="000000"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            maxLength={6}
            className="text-center text-2xl tracking-widest font-mono"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Button 
            onClick={verifyAndComplete} 
            disabled={loading || verifyCode.length !== 6}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'Enable 2FA'
            )}
          </Button>
          {onSkip && (
            <Button 
              variant="ghost" 
              onClick={onSkip}
              className="w-full text-muted-foreground"
            >
              Skip for now
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MFAEnrollment;
