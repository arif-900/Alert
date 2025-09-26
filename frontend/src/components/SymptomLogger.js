import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Slider } from './ui/slider';
import { Checkbox } from './ui/checkbox';
import { Alert, AlertDescription } from './ui/alert';
import { toast } from 'sonner';
import { 
  Heart, 
  Plus, 
  ArrowLeft, 
  AlertCircle, 
  Activity,
  Thermometer,
  Brain,
  Zap,
  Stethoscope,
  Save,
  Volume2,
  VolumeX
} from 'lucide-react';

export const SymptomLogger = ({ user, onLogout }) => {
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState({});
  const [customSymptom, setCustomSymptom] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSymptoms();
  }, []);

  const fetchSymptoms = async () => {
    try {
      const response = await axios.get('/symptoms');
      setSymptoms(response.data);
    } catch (error) {
      console.error('Failed to fetch symptoms:', error);
      toast.error('Failed to load symptoms');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'vital_signs': return <Thermometer className="w-4 h-4" />;
      case 'pain': return <Zap className="w-4 h-4" />;
      case 'respiratory': return <Stethoscope className="w-4 h-4" />;
      case 'neurological': return <Brain className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'vital_signs': return 'bg-red-100 text-red-800';
      case 'pain': return 'bg-orange-100 text-orange-800';
      case 'respiratory': return 'bg-blue-100 text-blue-800';
      case 'neurological': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleSymptomToggle = (symptom) => {
    const symptomId = symptom.id;
    setSelectedSymptoms(prev => {
      const updated = { ...prev };
      if (updated[symptomId]) {
        delete updated[symptomId];
      } else {
        updated[symptomId] = {
          id: symptomId,
          name: symptom.name,
          severity: 5,
          notes: ''
        };
      }
      return updated;
    });
  };

  const handleSeverityChange = (symptomId, severity) => {
    setSelectedSymptoms(prev => ({
      ...prev,
      [symptomId]: {
        ...prev[symptomId],
        severity: severity[0]
      }
    }));
  };

  const handleSymptomNotes = (symptomId, notes) => {
    setSelectedSymptoms(prev => ({
      ...prev,
      [symptomId]: {
        ...prev[symptomId],
        notes
      }
    }));
  };

  const addCustomSymptom = async () => {
    if (!customSymptom.trim()) return;

    try {
      const response = await axios.post(`/symptoms/custom?name=${encodeURIComponent(customSymptom)}`);
      const newSymptom = response.data;
      
      setSymptoms(prev => [...prev, newSymptom]);
      setSelectedSymptoms(prev => ({
        ...prev,
        [newSymptom.id]: {
          id: newSymptom.id,
          name: newSymptom.name,
          severity: 5,
          notes: ''
        }
      }));
      
      setCustomSymptom('');
      toast.success('Custom symptom added');
    } catch (error) {
      console.error('Failed to add custom symptom:', error);
      toast.error('Failed to add custom symptom');
    }
  };

  const playAlertSound = (riskLevel) => {
    if (!audioEnabled) return;

    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      let frequency, duration;

      switch (riskLevel) {
        case 'high':
          frequency = 800;
          duration = 1000;
          break;
        case 'critical':
          frequency = 1200;
          duration = 2000;
          break;
        default:
          return;
      }

      const oscillator = context.createOscillator();
      const gainNode = context.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, context.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + duration / 1000);

      oscillator.start();
      oscillator.stop(context.currentTime + duration / 1000);
    } catch (error) {
      console.error('Audio playback failed:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const selectedSymptomsArray = Object.values(selectedSymptoms);
    if (selectedSymptomsArray.length === 0) {
      toast.error('Please select at least one symptom');
      return;
    }

    setSubmitting(true);

    try {
      const symptomData = {
        symptoms: selectedSymptomsArray,
        additional_notes: additionalNotes
      };

      const response = await axios.post('/symptoms/log', symptomData);
      const result = response.data;

      setPrediction(result);

      // Play alert sound for high risk
      if (result.risk_level === 'high' || result.risk_level === 'critical') {
        playAlertSound(result.risk_level);
      }

      // Show appropriate toast based on risk level
      switch (result.risk_level) {
        case 'low':
          toast.success('Symptoms logged successfully', {
            description: 'Risk level is low. Continue monitoring.'
          });
          break;
        case 'medium':
          toast.warning('Symptoms logged', {
            description: 'Medium risk detected. Please monitor closely.'
          });
          break;
        case 'high':
          toast.error('High Risk Alert!', {
            description: 'Emergency contacts have been notified.'
          });
          break;
        case 'critical':
          toast.error('CRITICAL ALERT!', {
            description: 'Seek immediate medical attention! Contacts notified.'
          });
          break;
      }

      // Reset form
      setSelectedSymptoms({});
      setAdditionalNotes('');
      
    } catch (error) {
      console.error('Failed to log symptoms:', error);
      toast.error('Failed to log symptoms', {
        description: error.response?.data?.detail || 'Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getRiskLevelInfo = (riskLevel) => {
    switch (riskLevel) {
      case 'low':
        return {
          color: 'text-green-600',
          bgColor: 'bg-green-100',
          icon: '✓',
          message: 'Low risk - Continue normal monitoring'
        };
      case 'medium':
        return {
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-100',
          icon: '⚠️',
          message: 'Medium risk - Monitor symptoms closely'
        };
      case 'high':
        return {
          color: 'text-red-600',
          bgColor: 'bg-red-100',
          icon: '🚨',
          message: 'High risk - Emergency contacts notified'
        };
      case 'critical':
        return {
          color: 'text-red-800',
          bgColor: 'bg-red-200',
          icon: '🆘',
          message: 'CRITICAL - Seek immediate medical attention!'
        };
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  const groupedSymptoms = symptoms.reduce((acc, symptom) => {
    if (!acc[symptom.category]) {
      acc[symptom.category] = [];
    }
    acc[symptom.category].push(symptom);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50">
      {/* Navigation Header */}
      <header className="bg-white/70 backdrop-blur-md border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="text-gray-600">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-orange-500 rounded-lg flex items-center justify-center">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Log Symptoms</h1>
              </div>
            </div>

            <Button
              onClick={() => setAudioEnabled(!audioEnabled)}
              variant="ghost"
              size="sm"
              className="text-gray-600"
              data-testid="audio-toggle-button"
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Prediction Result */}
        {prediction && (
          <Alert className={`mb-8 ${getRiskLevelInfo(prediction.risk_level)?.bgColor} border-0 alert-bounce animate-fade-in-up`}>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center gap-2">
              <span className="text-2xl">{getRiskLevelInfo(prediction.risk_level)?.icon}</span>
              <div>
                <div className="font-semibold">
                  Risk Level: {prediction.risk_level.toUpperCase()} 
                  ({(prediction.emergency_prediction * 100).toFixed(1)}% confidence)
                </div>
                <div className={getRiskLevelInfo(prediction.risk_level)?.color}>
                  {getRiskLevelInfo(prediction.risk_level)?.message}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Symptom Selection */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm animate-fade-in-up">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-teal-600" />
                  Select Your Symptoms
                </CardTitle>
                <CardDescription>
                  Choose the symptoms you're experiencing and rate their severity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {Object.entries(groupedSymptoms).map(([category, categorySymptoms]) => (
                  <div key={category} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge className={`${getCategoryColor(category)} capitalize`}>
                        {getCategoryIcon(category)}
                        {category.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {categorySymptoms.map((symptom) => (
                        <div
                          key={symptom.id}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            selectedSymptoms[symptom.id]
                              ? 'border-teal-500 bg-teal-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                          onClick={() => handleSymptomToggle(symptom)}
                          data-testid={`symptom-${symptom.name.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={!!selectedSymptoms[symptom.id]}
                              onChange={() => {}} // Handled by parent click
                            />
                            <span className="font-medium text-gray-900">
                              {symptom.name}
                            </span>
                          </div>
                          
                          {selectedSymptoms[symptom.id] && (
                            <div className="mt-4 space-y-3" onClick={(e) => e.stopPropagation()}>
                              <div>
                                <Label className="text-sm text-gray-600">
                                  Severity: {selectedSymptoms[symptom.id].severity}/10
                                </Label>
                                <div className="mt-2">
                                  <Slider
                                    value={[selectedSymptoms[symptom.id].severity]}
                                    onValueChange={(value) => handleSeverityChange(symptom.id, value)}
                                    max={10}
                                    min={1}
                                    step={1}
                                    className="w-full"
                                    data-testid={`severity-slider-${symptom.name.toLowerCase().replace(/\s+/g, '-')}`}
                                  />
                                </div>
                                <div className="flex justify-between text-xs text-gray-500 mt-1">
                                  <span>Mild</span>
                                  <span>Severe</span>
                                </div>
                              </div>
                              
                              <div>
                                <Label className="text-sm text-gray-600">Notes (optional)</Label>
                                <Input
                                  placeholder="Additional details..."
                                  value={selectedSymptoms[symptom.id].notes}
                                  onChange={(e) => handleSymptomNotes(symptom.id, e.target.value)}
                                  className="mt-1"
                                  data-testid={`symptom-notes-${symptom.name.toLowerCase().replace(/\s+/g, '-')}`}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Add Custom Symptom */}
                <div className="space-y-3 pt-4 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-teal-600" />
                    Add Custom Symptom
                  </h4>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter symptom name..."
                      value={customSymptom}
                      onChange={(e) => setCustomSymptom(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addCustomSymptom()}
                      className="flex-1"
                      data-testid="custom-symptom-input"
                    />
                    <Button 
                      onClick={addCustomSymptom}
                      disabled={!customSymptom.trim()}
                      className="bg-teal-600 hover:bg-teal-700"
                      data-testid="add-custom-symptom-button"
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Summary & Submit */}
          <div className="space-y-6">
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-orange-600" />
                  Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm text-gray-600">Selected Symptoms</Label>
                  <div className="mt-2 space-y-2" data-testid="selected-symptoms-summary">
                    {Object.values(selectedSymptoms).length === 0 ? (
                      <p className="text-sm text-gray-500">No symptoms selected</p>
                    ) : (
                      Object.values(selectedSymptoms).map((symptom) => (
                        <div key={symptom.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <span className="text-sm font-medium">{symptom.name}</span>
                          <Badge className={`severity-${symptom.severity} text-white text-xs`}>
                            {symptom.severity}/10
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="additional-notes" className="text-sm text-gray-600">
                    Additional Notes
                  </Label>
                  <Textarea
                    id="additional-notes"
                    placeholder="Any additional information about your symptoms..."
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    rows={3}
                    className="resize-none"
                    data-testid="additional-notes-textarea"
                  />
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={submitting || Object.keys(selectedSymptoms).length === 0}
                  className="w-full bg-gradient-to-r from-teal-500 to-orange-500 hover:from-teal-600 hover:to-orange-600 text-white font-medium py-3 btn-hover-lift"
                  data-testid="submit-symptoms-button"
                >
                  {submitting ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span className="loading-dots">Processing</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      Log Symptoms
                    </div>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};