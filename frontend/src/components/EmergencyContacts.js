import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { 
  Users, 
  Plus, 
  ArrowLeft, 
  Phone, 
  Mail, 
  User, 
  Trash2, 
  Edit,
  Heart,
  UserCheck,
  Shield
} from 'lucide-react';

export const EmergencyContacts = ({ user, onLogout }) => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    relationship: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const response = await axios.get('/emergency-contacts');
      setContacts(response.data);
    } catch (error) {
      console.error('Failed to fetch contacts:', error);
      toast.error('Failed to load emergency contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleRelationshipChange = (value) => {
    setFormData(prev => ({
      ...prev,
      relationship: value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      relationship: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.relationship) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);

    try {
      const response = await axios.post('/emergency-contacts', formData);
      setContacts(prev => [...prev, response.data]);
      
      toast.success('Emergency contact added successfully');
      setShowAddDialog(false);
      resetForm();
    } catch (error) {
      console.error('Failed to add contact:', error);
      toast.error('Failed to add emergency contact');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteContact = async (contactId) => {
    if (!window.confirm('Are you sure you want to remove this emergency contact?')) {
      return;
    }

    try {
      await axios.delete(`/emergency-contacts/${contactId}`);
      setContacts(prev => prev.filter(contact => contact.id !== contactId));
      toast.success('Emergency contact removed');
    } catch (error) {
      console.error('Failed to delete contact:', error);
      toast.error('Failed to remove emergency contact');
    }
  };

  const getRelationshipIcon = (relationship) => {
    switch (relationship.toLowerCase()) {
      case 'spouse':
      case 'partner':
        return <Heart className="w-4 h-4" />;
      case 'family':
      case 'parent':
      case 'child':
      case 'sibling':
        return <Users className="w-4 h-4" />;
      case 'doctor':
      case 'healthcare':
        return <UserCheck className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRelationshipColor = (relationship) => {
    switch (relationship.toLowerCase()) {
      case 'spouse':
      case 'partner':
        return 'bg-pink-100 text-pink-800';
      case 'family':
      case 'parent':
      case 'child':
      case 'sibling':
        return 'bg-blue-100 text-blue-800';
      case 'doctor':
      case 'healthcare':
        return 'bg-green-100 text-green-800';
      case 'friend':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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
                <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Emergency Contacts</h1>
              </div>
            </div>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                  data-testid="add-contact-button"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Contact
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-orange-600" />
                    Add Emergency Contact
                  </DialogTitle>
                  <DialogDescription>
                    Add someone who should be notified during health emergencies
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-gray-700 font-medium">
                      Full Name *
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        required
                        placeholder="Enter contact's full name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className="pl-10"
                        data-testid="contact-name-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-gray-700 font-medium">
                      Email Address *
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        placeholder="Enter email address"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="pl-10"
                        data-testid="contact-email-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-700 font-medium">
                      Phone Number
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="Enter phone number"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="pl-10"
                        data-testid="contact-phone-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="relationship" className="text-gray-700 font-medium">
                      Relationship *
                    </Label>
                    <Select value={formData.relationship} onValueChange={handleRelationshipChange}>
                      <SelectTrigger data-testid="contact-relationship-select">
                        <SelectValue placeholder="Select relationship" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="spouse">Spouse</SelectItem>
                        <SelectItem value="partner">Partner</SelectItem>
                        <SelectItem value="parent">Parent</SelectItem>
                        <SelectItem value="child">Child</SelectItem>
                        <SelectItem value="sibling">Sibling</SelectItem>
                        <SelectItem value="family">Other Family</SelectItem>
                        <SelectItem value="friend">Friend</SelectItem>
                        <SelectItem value="doctor">Doctor</SelectItem>
                        <SelectItem value="healthcare">Healthcare Provider</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowAddDialog(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={submitting}
                      className="bg-orange-600 hover:bg-orange-700"
                      data-testid="save-contact-button"
                    >
                      {submitting ? (
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Adding...
                        </div>
                      ) : (
                        'Add Contact'
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Section */}
        <div className="mb-8 animate-fade-in-up">
          <Card className="border-0 shadow-lg bg-gradient-to-r from-orange-500 to-red-500 text-white">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold mb-2">Emergency Contact System</h2>
                  <p className="text-orange-100">
                    These contacts will be automatically notified via email when high-risk health events are detected. 
                    Make sure to add trusted individuals who can respond quickly in emergencies.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contacts List */}
        <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          {contacts.length === 0 ? (
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-10 h-10 text-orange-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Emergency Contacts</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  You haven't added any emergency contacts yet. Add trusted individuals who should be notified during health emergencies.
                </p>
                <Button 
                  onClick={() => setShowAddDialog(true)}
                  className="bg-orange-600 hover:bg-orange-700 text-white btn-hover-lift"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Contact
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="contacts-list">
              {contacts.map((contact, index) => (
                <Card 
                  key={contact.id} 
                  className="border-0 shadow-lg bg-white/80 backdrop-blur-sm card-hover contact-card"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                          <span className="text-orange-600 font-bold text-lg">
                            {contact.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900" data-testid={`contact-name-${index}`}>
                            {contact.name}
                          </h3>
                          <Badge className={`${getRelationshipColor(contact.relationship)} text-xs capitalize`}>
                            {getRelationshipIcon(contact.relationship)}
                            <span className="ml-1">{contact.relationship}</span>
                          </Badge>
                        </div>
                      </div>
                      
                      <Button
                        onClick={() => deleteContact(contact.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-contact-${index}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="w-4 h-4" />
                        <span data-testid={`contact-email-${index}`}>{contact.email}</span>
                      </div>
                      
                      {contact.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4" />
                          <span data-testid={`contact-phone-${index}`}>{contact.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-xs text-gray-500">
                        Added {new Date(contact.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Additional Info */}
        {contacts.length > 0 && (
          <Card className="mt-8 border-0 shadow-lg bg-blue-50/80 backdrop-blur-sm animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-blue-900 mb-2">Alert Notification Process</h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• High-risk events automatically trigger email alerts to all contacts</li>
                    <li>• Critical events include patient details, symptoms, and risk assessment</li>
                    <li>• You will also receive a copy of all emergency notifications</li>
                    <li>• Audio alerts will play on your device for immediate attention</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};