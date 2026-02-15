import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageSquare, Shield, FileText, Zap, Globe, Clock } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Home: React.FC = () => {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative bg-primary-900 pt-20 pb-32 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-900 to-primary-800 mix-blend-multiply" />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-primary-800 to-transparent opacity-20 transform skew-x-12" />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center">
          <div className="inline-flex items-center px-4 py-2 rounded-full border border-primary-700 bg-primary-800/50 backdrop-blur-sm mb-8 animate-fade-in">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-accent-500 text-white mr-3">NEW</span>
            <span className="text-sm text-primary-100">Kawkab AI Law Bot 2.0 is now live</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-heading font-bold text-white tracking-tight mb-6 max-w-4xl animate-slide-up">
            Your Personal AI Legal Assistant, <span className="text-accent-500">Available 24/7</span>
          </h1>
          
          <p className="mt-4 text-xl text-primary-100 max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Get instant, accurate legal guidance, document analysis, and contract drafting powered by advanced artificial intelligence.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Link to="/register">
              <Button size="lg" variant="accent" rightIcon={<ArrowRight className="w-5 h-5" />}>
                Start Free Consultation
              </Button>
            </Link>
            <Link to="/features">
              <Button size="lg" variant="outline" className="text-white border-primary-700 hover:bg-primary-800 hover:text-white">
                View Features
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary-900 mb-4">
              Why Choose Kawkab AI?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              We combine cutting-edge AI technology with comprehensive legal databases to provide reliable assistance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<MessageSquare className="w-8 h-8 text-accent-500" />}
              title="Instant Legal Answers"
              description="Get immediate responses to your legal queries with citations from relevant laws and regulations."
            />
            <FeatureCard 
              icon={<FileText className="w-8 h-8 text-accent-500" />}
              title="Document Analysis"
              description="Upload contracts and legal documents for instant summary, risk assessment, and key clause extraction."
            />
            <FeatureCard 
              icon={<Shield className="w-8 h-8 text-accent-500" />}
              title="Secure & Confidential"
              description="Your data is encrypted with enterprise-grade security. We prioritize your privacy and confidentiality."
            />
            <FeatureCard 
              icon={<Zap className="w-8 h-8 text-accent-500" />}
              title="Smart Drafting"
              description="Generate professional legal documents and contracts customized to your specific needs in seconds."
            />
            <FeatureCard 
              icon={<Globe className="w-8 h-8 text-accent-500" />}
              title="Multi-Jurisdiction"
              description="Support for legal frameworks across multiple countries with localized knowledge bases."
            />
            <FeatureCard 
              icon={<Clock className="w-8 h-8 text-accent-500" />}
              title="24/7 Availability"
              description="Legal assistance whenever you need it. No appointments, no waiting times, just instant support."
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-primary-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <StatItem number="50k+" label="Users Trusted" />
            <StatItem number="1M+" label="Queries Answered" />
            <StatItem number="99%" label="Satisfaction Rate" />
            <StatItem number="24/7" label="Support" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary-900 mb-6">
            Ready to Transform Your Legal Experience?
          </h2>
          <p className="text-lg text-gray-600 mb-10">
            Join thousands of individuals and businesses who trust Kawkab AI for their legal needs.
          </p>
          <Link to="/register">
            <Button size="lg" variant="primary" className="px-12">
              Get Started for Free
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({ icon, title, description }) => (
  <div className="p-8 bg-gray-50 rounded-2xl border border-gray-100 hover:shadow-lg transition-shadow duration-300">
    <div className="bg-white p-3 rounded-xl inline-flex shadow-sm mb-6">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-primary-900 mb-3">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </div>
);

const StatItem: React.FC<{ number: string; label: string }> = ({ number, label }) => (
  <div>
    <div className="text-4xl font-bold text-white mb-2">{number}</div>
    <div className="text-primary-200 font-medium">{label}</div>
  </div>
);
