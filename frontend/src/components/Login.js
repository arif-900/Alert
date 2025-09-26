import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { toast } from 'sonner';
import { Mail, Lock, Heart, Shield, Activity } from 'lucide-react';

export const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/auth/login', formData);
      const { access_token, user } = response.data;
      
      toast.success('Welcome back!', {
        description: 'Successfully logged into AlertRx'
      });
      
      onLogin(user, access_token);
    } catch (error) {
      const message = error.response?.data?.detail || 'Login failed. Please try again.';
      setError(message);
      toast.error('Login Failed', {
        description: message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 flex items-center justify-center p-4">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-teal-200 rounded-full opacity-20 blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-200 rounded-full opacity-20 blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative">
        {/* Logo/Brand Section */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-teal-500 to-orange-500 rounded-2xl mb-4 shadow-lg">
            <Heart className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent mb-2">
            AlertRx
          </h1>
          <p className="text-gray-600 text-lg">Your Health Guardian</p>
        </div>

        {/* Login Card */}
        <Card className="glass shadow-2xl border-0 animate-fade-in-scale">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-semibold text-gray-800 flex items-center gap-2">
              <Shield className="w-5 h-5 text-teal-600" />
              Welcome Back
            </CardTitle>
            <CardDescription className="text-gray-600">
              Sign in to access your health monitoring dashboard
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert className="border-red-200 bg-red-50 animate-fade-in-up">
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-700 font-medium">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    className="pl-10 input-focus border-gray-200 focus:border-teal-400"
                    data-testid="login-email-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-700 font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    className="pl-10 input-focus border-gray-200 focus:border-teal-400"
                    data-testid="login-password-input"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white font-medium py-3 btn-hover-lift shadow-lg"
                data-testid="login-submit-button"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span className="loading-dots">Signing in</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Sign In
                  </div>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-gray-100">
              <p className="text-center text-gray-600">
                Don't have an account?{' '}
                <Link
                  to="/signup"
                  className="text-teal-600 hover:text-teal-700 font-medium hover:underline transition-colors"
                  data-testid="signup-link"
                >
                  Sign up here
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Features Preview */}
        <div className="mt-8 grid grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="text-center p-4 glass rounded-xl card-hover">
            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Activity className="w-4 h-4 text-teal-600" />
            </div>
            <p className="text-sm text-gray-600 font-medium">Real-time Monitoring</p>
          </div>
          <div className="text-center p-4 glass rounded-xl card-hover">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Shield className="w-4 h-4 text-orange-600" />
            </div>
            <p className="text-sm text-gray-600 font-medium">Smart Alerts</p>
          </div>
          <div className="text-center p-4 glass rounded-xl card-hover">
            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Heart className="w-4 h-4 text-teal-600" />
            </div>
            <p className="text-sm text-gray-600 font-medium">Health Insights</p>
          </div>
        </div>
      </div>
    </div>
  );
};