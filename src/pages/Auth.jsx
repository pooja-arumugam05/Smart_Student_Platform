import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, GraduationCap, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';

export default function Auth() {
  const { refreshProfile } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const [signUpData, setSignUpData] = useState({
    full_name: '', email: '', password: '', confirm_password: '', education_type: 'school'
  });
  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  function validateSignUp() {
    const e = {};
    if (!signUpData.full_name.trim()) e.full_name = 'Full name is required';
    if (!signUpData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email required';
    if (signUpData.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (signUpData.password !== signUpData.confirm_password) e.confirm_password = 'Passwords do not match';
    return e;
  }

  function validateSignIn() {
    const e = {};
    if (!signInData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email required';
    if (!signInData.password) e.password = 'Password is required';
    return e;
  }

  async function handleSignUp(ev) {
    ev.preventDefault();
    const e = validateSignUp();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setErrors({});
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: signUpData.email,
        password: signUpData.password,
      });
      if (error) throw error;
      if (data.user) {
        await supabase.from('profiles').insert({
          id: data.user.id,
          full_name: signUpData.full_name,
          email: signUpData.email,
          education_type: signUpData.education_type,
          created_at: new Date().toISOString(),
        });
        await refreshProfile();
        toast.success('Account created! Welcome to ThinkMate 🎉');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.message || 'Sign up failed');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignIn(ev) {
    ev.preventDefault();
    const e = validateSignIn();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setErrors({});
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: signInData.email,
        password: signInData.password,
      });
      if (error) throw error;
      toast.success('Welcome back! 👋');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  }

  function toggle() {
    setMode(m => m === 'signin' ? 'signup' : 'signin');
    setErrors({});
  }

  const inputCls = (err) => `w-full px-4 py-3 rounded-xl border ${err ? 'border-red-400 focus:ring-red-400' : 'border-dark-gray/30 dark:border-muted-blue/30 focus:ring-dark-teal'} bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white placeholder-muted-blue/50 focus:outline-none focus:ring-2 focus:border-transparent transition text-sm`;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-dark-teal via-muted-blue to-very-dark-blue dark:from-very-dark-blue dark:via-dark-teal dark:to-muted-blue">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle className="[&_button]:bg-white/10 [&_button]:text-white [&_button]:hover:bg-white/20" />
      </div>
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white/5 rounded-full blur-2xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white dark:bg-very-dark-blue rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-dark-teal to-muted-blue px-8 pt-8 pb-6">
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center shadow-lg">
                <GraduationCap className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white text-center">ThinkMate</h1>
            <p className="text-white/80 text-center text-sm mt-1">Smart Student Support Platform</p>
          </div>

          {/* Tab switcher */}
          <div className="flex border-b border-dark-gray/20 dark:border-muted-blue/30">
            {['signin', 'signup'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setErrors({}); }}
                className={`flex-1 py-3.5 text-sm font-semibold transition-all duration-300 ${
                  mode === m
                    ? 'text-dark-teal dark:text-muted-blue border-b-2 border-dark-teal dark:border-muted-blue'
                    : 'text-muted-blue dark:text-muted-blue/70 hover:text-dark-gray dark:hover:text-white'
                }`}
              >
                {m === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <div className="px-8 py-7">
            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={signInData.email}
                    onChange={e => setSignInData(p => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className={inputCls(errors.email)}
                    autoComplete="email"
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={signInData.password}
                      onChange={e => setSignInData(p => ({ ...p, password: e.target.value }))}
                      placeholder="••••••••"
                      className={`${inputCls(errors.password)} pr-12`}
                      autoComplete="current-password"
                    />
                    <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-blue/50 hover:text-muted-blue">
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-dark-teal to-muted-blue hover:from-muted-blue hover:to-dark-teal text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg mt-2"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sign In'}
                </button>

                <p className="text-center text-sm text-muted-blue dark:text-muted-blue/70">
                  New here?{' '}
                  <button type="button" onClick={toggle} className="text-dark-teal dark:text-muted-blue font-semibold hover:underline">
                    Create an account
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={signUpData.full_name}
                    onChange={e => setSignUpData(p => ({ ...p, full_name: e.target.value }))}
                    placeholder="Jane Doe"
                    className={inputCls(errors.full_name)}
                    autoComplete="name"
                  />
                  {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Education Type</label>
                  <select
                    value={signUpData.education_type}
                    onChange={e => setSignUpData(p => ({ ...p, education_type: e.target.value }))}
                    className={inputCls(false)}
                  >
                    <option value="school">School</option>
                    <option value="college">College</option>
                    <option value="general">General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={signUpData.email}
                    onChange={e => setSignUpData(p => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className={inputCls(errors.email)}
                    autoComplete="email"
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={signUpData.password}
                      onChange={e => setSignUpData(p => ({ ...p, password: e.target.value }))}
                      placeholder="••••••••"
                      className={`${inputCls(errors.password)} pr-12`}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-blue/50 hover:text-muted-blue">
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-blue dark:text-muted-blue/80 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={signUpData.confirm_password}
                      onChange={e => setSignUpData(p => ({ ...p, confirm_password: e.target.value }))}
                      placeholder="••••••••"
                      className={`${inputCls(errors.confirm_password)} pr-12`}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowConfirmPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.confirm_password && <p className="text-red-500 text-xs mt-1">{errors.confirm_password}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-dark-teal to-muted-blue hover:from-muted-blue hover:to-dark-teal text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg mt-2"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
                </button>

                <p className="text-center text-sm text-muted-blue dark:text-muted-blue/70">
                  Already have an account?{' '}
                  <button type="button" onClick={toggle} className="text-dark-teal dark:text-muted-blue font-semibold hover:underline">
                    Sign In
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-white/60 text-xs mt-6">
          © 2025 ThinkMate · Smart Student Support Platform
        </p>
      </div>
    </div>
  );
}
