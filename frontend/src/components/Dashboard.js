import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { 
  Heart, 
  Activity, 
  AlertCircle, 
  Users, 
  Plus, 
  LogOut, 
  Bell,
  Calendar,
  TrendingUp,
  Shield,
  Phone,
  Mail
} from 'lucide-react';

export const Dashboard = ({ user, onLogout }) => {
  const [recentLogs, setRecentLogs] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [stats, setStats] = useState({
    totalLogs: 0,
    highRiskEvents: 0,
    contactsCount: 0
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [logsResponse, contactsResponse] = await Promise.all([
        axios.get('/symptom-logs'),
        axios.get('/emergency-contacts')
      ]);

      const logs = logsResponse.data.slice(0, 5); // Get recent 5 logs
      const contacts = contactsResponse.data;
      
      setRecentLogs(logs);
      setEmergencyContacts(contacts);
      
      // Calculate stats
      const highRiskCount = logsResponse.data.filter(log => 
        log.risk_level === 'high' || log.risk_level === 'critical'
      ).length;
      
      setStats({
        totalLogs: logsResponse.data.length,
        highRiskEvents: highRiskCount,
        contactsCount: contacts.length
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadgeColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-red-100 text-red-800';
      case 'critical': return 'bg-red-600 text-white';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleLogout = () => {
    toast.success('Logged out successfully');
    onLogout();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50">
      {/* Navigation Header */}
      <header className="bg-white/70 backdrop-blur-md border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent">
                    AlertRx
                  </h1>
                  <p className="text-sm text-gray-600">Health Monitor</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                  <span className="text-teal-600 font-semibold">
                    {user.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="font-medium">{user.full_name}</span>
                <Badge className="bg-teal-100 text-teal-800 capitalize">
                  {user.role}
                </Badge>
              </div>
              
              <Button 
                onClick={handleLogout}
                variant="outline" 
                size="sm"
                className="text-gray-600 border-gray-300 hover:bg-gray-50"
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in-up">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user.full_name}
          </h2>
          <p className="text-gray-600">
            Monitor your health status and stay alert to potential risks
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Logs</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="total-logs-count">
                    {stats.totalLogs}
                  </p>
                </div>
                <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                  <Activity className="w-6 h-6 text-teal-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">High Risk Events</p>
                  <p className="text-3xl font-bold text-red-600" data-testid="high-risk-count">
                    {stats.highRiskEvents}
                  </p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Emergency Contacts</p>
                  <p className="text-3xl font-bold text-orange-600" data-testid="contacts-count">
                    {stats.contactsCount}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <Link to="/log-symptoms">
            <Card className="card-hover cursor-pointer border-0 shadow-lg bg-gradient-to-br from-teal-500 to-teal-600 text-white">
              <CardContent className="p-6 text-center">
                <Plus className="w-8 h-8 mx-auto mb-3" />
                <h3 className="font-semibold">Log Symptoms</h3>
                <p className="text-sm text-teal-100 mt-1">Record new health data</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/emergency-contacts">
            <Card className="card-hover cursor-pointer border-0 shadow-lg bg-gradient-to-br from-orange-500 to-orange-600 text-white">
              <CardContent className="p-6 text-center">
                <Phone className="w-8 h-8 mx-auto mb-3" />
                <h3 className="font-semibold">Contacts</h3>
                <p className="text-sm text-orange-100 mt-1">Manage emergency contacts</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/history">
            <Card className="card-hover cursor-pointer border-0 shadow-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 mx-auto mb-3" />
                <h3 className="font-semibold">History</h3>
                <p className="text-sm text-blue-100 mt-1">View health trends</p>
              </CardContent>
            </Card>
          </Link>

          <Card className="card-hover cursor-pointer border-0 shadow-lg bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6 text-center">
              <Shield className="w-8 h-8 mx-auto mb-3" />
              <h3 className="font-semibold">Settings</h3>
              <p className="text-sm text-purple-100 mt-1">Configure alerts</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity & Emergency Contacts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          {/* Recent Symptom Logs */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Your latest health monitoring entries
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No symptom logs yet</p>
                  <p className="text-sm">Start by logging your symptoms</p>
                </div>
              ) : (
                recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={getRiskBadgeColor(log.risk_level)}>
                          {log.risk_level}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          {formatDate(log.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-800">
                        {log.symptoms.length} symptom(s) logged
                      </p>
                      {log.alert_sent && (
                        <div className="flex items-center gap-1 mt-1">
                          <Bell className="w-3 h-3 text-red-500" />
                          <span className="text-xs text-red-600">Alert sent</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
              
              {recentLogs.length > 0 && (
                <div className="pt-2">
                  <Link to="/history">
                    <Button variant="outline" size="sm" className="w-full">
                      View All History
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Emergency Contacts */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-600" />
                Emergency Contacts
              </CardTitle>
              <CardDescription>
                People notified during high-risk events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {emergencyContacts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Phone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No emergency contacts</p>
                  <p className="text-sm">Add contacts for better safety</p>
                </div>
              ) : (
                emergencyContacts.slice(0, 3).map((contact) => (
                  <div key={contact.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg contact-card">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                      <span className="text-orange-600 font-semibold text-sm">
                        {contact.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{contact.name}</p>
                      <p className="text-sm text-gray-600">{contact.relationship}</p>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Mail className="w-3 h-3" />
                        {contact.email}
                      </div>
                    </div>
                  </div>
                ))
              )}
              
              <div className="pt-2">
                <Link to="/emergency-contacts">
                  <Button variant="outline" size="sm" className="w-full">
                    {emergencyContacts.length === 0 ? 'Add Contacts' : 'Manage Contacts'}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};