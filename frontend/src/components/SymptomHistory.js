import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { 
  History, 
  ArrowLeft, 
  Calendar, 
  Activity, 
  AlertCircle, 
  Bell,
  Search,
  Filter,
  TrendingUp,
  Eye,
  Download
} from 'lucide-react';

export const SymptomHistory = ({ user, onLogout }) => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, riskFilter]);

  const fetchLogs = async () => {
    try {
      const response = await axios.get('/symptom-logs');
      const sortedLogs = response.data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setLogs(sortedLogs);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      toast.error('Failed to load symptom history');
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    // Filter by risk level
    if (riskFilter !== 'all') {
      filtered = filtered.filter(log => log.risk_level === riskFilter);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.symptoms.some(symptom => 
          symptom.name?.toLowerCase().includes(searchTerm.toLowerCase())
        ) || 
        log.risk_level.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredLogs(filtered);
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

  const getRiskIcon = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return '✓';
      case 'medium': return '⚠️';
      case 'high': return '🚨';
      case 'critical': return '🆘';
      default: return '?';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateLong = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateStats = () => {
    return {
      total: logs.length,
      low: logs.filter(log => log.risk_level === 'low').length,
      medium: logs.filter(log => log.risk_level === 'medium').length,
      high: logs.filter(log => log.risk_level === 'high').length,
      critical: logs.filter(log => log.risk_level === 'critical').length,
      alertsSent: logs.filter(log => log.alert_sent).length
    };
  };

  const exportData = () => {
    const csvContent = [
      ['Date', 'Time', 'Risk Level', 'Prediction Score', 'Symptoms', 'Alert Sent'],
      ...logs.map(log => [
        new Date(log.timestamp).toLocaleDateString(),
        new Date(log.timestamp).toLocaleTimeString(),
        log.risk_level,
        (log.emergency_prediction * 100).toFixed(1) + '%',
        log.symptoms.map(s => `${s.name} (${s.severity}/10)`).join('; '),
        log.alert_sent ? 'Yes' : 'No'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `symptom-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast.success('History exported successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  const stats = calculateStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50">
      {/* Navigation Header */}
      <header className="bg-white/70 backdrop-blur-md border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="text-gray-600">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <History className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Symptom History</h1>
              </div>
            </div>

            <Button 
              onClick={exportData}
              variant="outline"
              size="sm"
              className="text-gray-600"
              data-testid="export-history-button"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8 animate-fade-in-up">
          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-gray-900" data-testid="total-logs-stat">
                {stats.total}
              </div>
              <div className="text-sm text-gray-600">Total Logs</div>
            </CardContent>
          </Card>
          
          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600" data-testid="low-risk-stat">
                {stats.low}
              </div>
              <div className="text-sm text-gray-600">Low Risk</div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-600" data-testid="medium-risk-stat">
                {stats.medium}
              </div>
              <div className="text-sm text-gray-600">Medium Risk</div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600" data-testid="high-risk-stat">
                {stats.high}
              </div>
              <div className="text-sm text-gray-600">High Risk</div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600" data-testid="critical-risk-stat">
                {stats.critical}
              </div>
              <div className="text-sm text-gray-600">Critical</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search symptoms or risk levels..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="search-history-input"
                  />
                </div>
              </div>
              <div className="w-full md:w-48">
                <Select value={riskFilter} onValueChange={setRiskFilter}>
                  <SelectTrigger data-testid="risk-filter-select">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by risk" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Risk Levels</SelectItem>
                    <SelectItem value="low">Low Risk</SelectItem>
                    <SelectItem value="medium">Medium Risk</SelectItem>
                    <SelectItem value="high">High Risk</SelectItem>
                    <SelectItem value="critical">Critical Risk</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* History List */}
        <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          {filteredLogs.length === 0 ? (
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <History className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {logs.length === 0 ? 'No History Yet' : 'No Results Found'}
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  {logs.length === 0 
                    ? 'Start logging symptoms to build your health history and track patterns over time.'
                    : 'Try adjusting your search terms or filters to find the logs you\'re looking for.'
                  }
                </p>
                {logs.length === 0 && (
                  <Link to="/log-symptoms">
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white btn-hover-lift">
                      <Activity className="w-4 h-4 mr-2" />
                      Log Your First Symptoms
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4" data-testid="history-list">
              {filteredLogs.map((log, index) => (
                <Card 
                  key={log.id} 
                  className="border-0 shadow-lg bg-white/80 backdrop-blur-sm card-hover"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl" data-testid={`risk-icon-${index}`}>
                          {getRiskIcon(log.risk_level)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={getRiskBadgeColor(log.risk_level)} data-testid={`risk-badge-${index}`}>
                              {log.risk_level}
                            </Badge>
                            <span className="text-sm text-gray-600 font-medium">
                              {(log.emergency_prediction * 100).toFixed(1)}% confidence
                            </span>
                          </div>
                          <p className="text-sm text-gray-500" data-testid={`log-date-${index}`}>
                            {formatDate(log.timestamp)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {log.alert_sent && (
                          <Badge className="bg-red-100 text-red-800 text-xs" data-testid={`alert-sent-${index}`}>
                            <Bell className="w-3 h-3 mr-1" />
                            Alert Sent
                          </Badge>
                        )}
                        <Button
                          onClick={() => {
                            setSelectedLog(log);
                            setShowDetails(true);
                          }}
                          variant="ghost"
                          size="sm"
                          className="text-blue-600 hover:text-blue-800"
                          data-testid={`view-details-${index}`}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Details
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900">Symptoms Logged:</h4>
                      <div className="flex flex-wrap gap-2">
                        {log.symptoms.slice(0, 4).map((symptom, i) => (
                          <Badge key={i} variant="outline" className="text-xs" data-testid={`symptom-${index}-${i}`}>
                            {symptom.name} ({symptom.severity}/10)
                          </Badge>
                        ))}
                        {log.symptoms.length > 4 && (
                          <Badge variant="outline" className="text-xs text-gray-600">
                            +{log.symptoms.length - 4} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Detail Modal */}
        {showDetails && selectedLog && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border-0 shadow-2xl">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <span className="text-2xl">{getRiskIcon(selectedLog.risk_level)}</span>
                      Symptom Log Details
                    </CardTitle>
                    <CardDescription>
                      {formatDateLong(selectedLog.timestamp)}
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => setShowDetails(false)}
                    variant="ghost"
                    size="sm"
                    data-testid="close-details-button"
                  >
                    ✕
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Risk Assessment */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Risk Assessment</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600">Risk Level</div>
                      <Badge className={`${getRiskBadgeColor(selectedLog.risk_level)} mt-1`}>
                        {selectedLog.risk_level}
                      </Badge>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600">Prediction Confidence</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {(selectedLog.emergency_prediction * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Symptoms */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Reported Symptoms</h4>
                  <div className="space-y-3">
                    {selectedLog.symptoms.map((symptom, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900">{symptom.name}</span>
                          <Badge className={`severity-${symptom.severity} text-white text-xs`}>
                            {symptom.severity}/10
                          </Badge>
                        </div>
                        {symptom.notes && (
                          <p className="text-sm text-gray-600">{symptom.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Alert Status */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Alert Status</h4>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    {selectedLog.alert_sent ? (
                      <div className="flex items-center gap-2 text-red-600">
                        <Bell className="w-4 h-4" />
                        <span>Emergency alerts were sent to your contacts</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-gray-600">
                        <AlertCircle className="w-4 h-4" />
                        <span>No emergency alerts were triggered</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};