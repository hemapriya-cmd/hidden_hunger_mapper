import { useNavigate } from 'react-router-dom';
import { MapPin, TrendingUp, Users, Leaf, ArrowRight, CheckCircle2 } from 'lucide-react';

export const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background-default">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary to-primary-dark text-white overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="animate-in">
              <h1 className="font-heading font-bold text-4xl md:text-5xl lg:text-6xl tracking-tight mb-6">
                Hidden Hunger Mapper
              </h1>
              <p className="text-lg md:text-xl text-white/90 leading-relaxed mb-8">
                District-level nutrition intelligence system for Raichur, Karnataka. 
                Identify micronutrient deficiencies and align agricultural production for better health outcomes.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="bg-secondary hover:bg-secondary/90 text-secondary-foreground px-8 py-4 rounded-md font-heading font-semibold text-lg shadow-lg transition-transform active:scale-95 flex items-center justify-center space-x-2"
                  data-testid="get-started-button"
                >
                  <span>Get Started</span>
                  <ArrowRight size={20} />
                </button>
                <button
                  onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
                  className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white px-8 py-4 rounded-md font-heading font-semibold text-lg border-2 border-white/30 transition-all"
                  data-testid="learn-more-button"
                >
                  Learn More
                </button>
              </div>
            </div>
            <div className="hidden lg:block">
              <img
                src="https://images.unsplash.com/photo-1635913190231-f525ed18df8d?crop=entropy&cs=srgb&fm=jpg&q=85"
                alt="Farmer with technology"
                className="rounded-lg shadow-2xl w-full h-[400px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition */}
      <section className="py-16 bg-white" id="features">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-text-primary tracking-tight mb-4">
              Unique Value Proposition
            </h2>
            <p className="text-lg text-text-secondary max-w-3xl mx-auto">
              Bridging public health insights with agricultural intelligence for targeted intervention
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-sm hover:shadow-md transition-all" data-testid="feature-card-1">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <TrendingUp className="text-primary" size={24} />
              </div>
              <h3 className="font-heading font-semibold text-xl mb-3 text-text-primary">
                Visual Dashboards
              </h3>
              <p className="text-text-secondary leading-relaxed">
                Converts invisible nutrient deficiencies into clear visual dashboards for actionable insights.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-sm hover:shadow-md transition-all" data-testid="feature-card-2">
              <div className="w-12 h-12 bg-secondary/20 rounded-lg flex items-center justify-center mb-4">
                <Leaf className="text-secondary-dark" size={24} />
              </div>
              <h3 className="font-heading font-semibold text-xl mb-3 text-text-primary">
                Farming Advisories
              </h3>
              <p className="text-text-secondary leading-relaxed">
                Translates health data into practical farming advisories using AI-powered recommendations.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-sm hover:shadow-md transition-all" data-testid="feature-card-3">
              <div className="w-12 h-12 bg-status-sufficient/20 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle2 className="text-status-sufficient" size={24} />
              </div>
              <h3 className="font-heading font-semibold text-xl mb-3 text-text-primary">
                Preventive Governance
              </h3>
              <p className="text-text-secondary leading-relaxed">
                Enables preventive governance rather than reactive healthcare spending through data-driven policies.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-sm hover:shadow-md transition-all" data-testid="feature-card-4">
              <div className="w-12 h-12 bg-status-info/20 rounded-lg flex items-center justify-center mb-4">
                <MapPin className="text-status-info" size={24} />
              </div>
              <h3 className="font-heading font-semibold text-xl mb-3 text-text-primary">
                Scalable Solution
              </h3>
              <p className="text-text-secondary leading-relaxed">
                Scalable from one district to state and national levels for comprehensive coverage.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Target Users */}
      <section className="py-16 bg-background-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-text-primary tracking-tight mb-4">
              Built For
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-white p-8 rounded-lg shadow-sm border border-slate-200" data-testid="user-type-government">
              <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center mb-4 mx-auto">
                <Users className="text-white" size={32} />
              </div>
              <h3 className="font-heading font-bold text-2xl text-center mb-3 text-text-primary">
                Government Officials
              </h3>
              <p className="text-text-secondary text-center leading-relaxed">
                Agriculture and public health departments, district administrators, and policymakers need comprehensive analytics.
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-sm border border-slate-200" data-testid="user-type-farmer">
              <div className="w-16 h-16 bg-secondary rounded-lg flex items-center justify-center mb-4 mx-auto">
                <Leaf className="text-secondary-foreground" size={32} />
              </div>
              <h3 className="font-heading font-bold text-2xl text-center mb-3 text-text-primary">
                Farmer Community
              </h3>
              <p className="text-text-secondary text-center leading-relaxed">
                Farmers in Raichur district receive personalized crop recommendations and nutritional farming guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary-dark to-primary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-heading font-bold text-3xl md:text-4xl tracking-tight mb-6">
            Start Mapping Hidden Hunger Today
          </h2>
          <p className="text-lg text-white/90 mb-8 leading-relaxed">
            Join the mission to bridge healthcare and agriculture for better nutritional outcomes in Raichur district.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="bg-secondary hover:bg-secondary/90 text-secondary-foreground px-10 py-4 rounded-md font-heading font-bold text-lg shadow-xl transition-transform active:scale-95"
            data-testid="cta-button"
          >
            Access Dashboard
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-text-secondary">
          <p>&copy; 2026 Hidden Hunger Mapper - Raichur District, Karnataka</p>
        </div>
      </footer>
    </div>
  );
};
