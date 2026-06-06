import React, { useState } from 'react';
import { Target, AlertCircle, Phone, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const { loginWithGoogle, sendOtp, verifyOtp } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'selection' | 'phone' | 'otp'>('selection');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Login failed.');
      setIsSubmitting(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (phoneNumber !== '9884674040' && phoneNumber !== '9380861234') {
       setError("Unauthorized. Only master numbers (9884674040, 9380861234) are allowed.");
       return;
    }
    setIsSubmitting(true);
    try {
      const result = await sendOtp(`+91${phoneNumber}`, 'phone-sign-in-button');
      setConfirmationResult(result);
      setMode('otp');
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP. Ensure Phone Auth is enabled in Firebase Console.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await verifyOtp(confirmationResult, otp);
    } catch (err: any) {
      setError(err.message || 'Invalid OTP.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="bg-slate-900 p-4 rounded-3xl shadow-lg ring-1 ring-slate-900/10 mb-2">
            <Target className="w-12 h-12 text-orange-500" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-800">
          ONX <span className="text-orange-600">TARGET SPORTS</span>
        </h2>
        <p className="mt-2 text-center text-xs font-bold uppercase tracking-widest text-slate-500">
          Academy Billing System - Master Access
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-3xl sm:px-10 border border-slate-200">
          
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-600 rounded-xl p-4 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          {mode === 'selection' && (
            <div className="space-y-4">
              <button
                onClick={handleGoogleLogin}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-3 py-4 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-base shadow-lg shadow-slate-200 transition-all font-sans disabled:opacity-50"
              >
                <Mail className="w-5 h-5" />
                Sign in with Master Email
              </button>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-slate-400 font-medium">Or</span>
                </div>
              </div>

              <button
                onClick={() => setMode('phone')}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-3 py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-base shadow-lg shadow-orange-200 transition-all font-sans disabled:opacity-50"
              >
                <Phone className="w-5 h-5" />
                Sign in with OTP (Recovery)
              </button>
            </div>
          )}

          {mode === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="flex items-center mb-4">
                <button type="button" onClick={() => { setMode('selection'); setError(null); }} className="p-2 -ml-2 text-slate-400 hover:bg-slate-50 rounded-full transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 ml-2">Phone Login</h3>
              </div>
              <div className="space-y-1">
                 <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 ml-1">Master Mobile Number</label>
                 <div className="flex">
                   <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-500 font-bold sm:text-sm">
                     +91
                   </span>
                   <input
                     type="tel"
                     required
                     value={phoneNumber}
                     onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                     placeholder="98846..."
                     className="flex-1 w-full px-4 py-3 bg-white border border-slate-200 rounded-r-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all font-mono font-bold text-slate-900"
                   />
                 </div>
              </div>
              <button
                id="phone-sign-in-button"
                type="submit"
                disabled={isSubmitting || phoneNumber.length !== 10}
                className="w-full mt-2 flex items-center justify-center py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-base shadow-lg shadow-orange-200 transition-all font-sans disabled:opacity-50"
              >
                {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          )}

          {mode === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center mb-4">
                <button type="button" onClick={() => { setMode('phone'); setError(null); }} className="p-2 -ml-2 text-slate-400 hover:bg-slate-50 rounded-full transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 ml-2">Verify OTP</h3>
              </div>
              <div className="space-y-1">
                 <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 ml-1">Enter 6-digit OTP sent to +91 {phoneNumber}</label>
                 <input
                   type="text"
                   required
                   value={otp}
                   onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                   placeholder="000000"
                   className="w-full text-center tracking-[0.5em] px-4 py-3 bg-slate-50 border border-slate-200 border-none rounded-xl focus:ring-2 focus:ring-orange-500 transition-all font-mono font-bold text-slate-900 text-xl"
                 />
              </div>
              <button
                type="submit"
                disabled={isSubmitting || otp.length !== 6}
                className="w-full mt-2 flex items-center justify-center py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-base shadow-lg shadow-orange-200 transition-all font-sans disabled:opacity-50"
              >
                {isSubmitting ? 'Verifying...' : 'Verify OTP & Login'}
              </button>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col gap-2">
            <p className="text-xs text-center text-slate-400 font-medium leading-relaxed">
              If phone authentication is failing, ensure it is enabled in your Firebase Console Authentication settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
