import { Link, useNavigate } from 'react-router-dom';
import { LogOut, LayoutDashboard, User } from 'lucide-react';
import { getUser, logout } from '../utils/auth';

export const Navbar = () => {
  const navigate = useNavigate();
  const user = getUser();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/dashboard" className="flex items-center space-x-3" data-testid="logo-link">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">HH</span>
            </div>
            <span className="font-heading font-bold text-xl text-primary">Hidden Hunger Mapper</span>
          </Link>

          <div className="flex items-center space-x-4">
            <Link
              to="/dashboard"
              className="flex items-center space-x-2 px-4 py-2 text-text-secondary hover:text-primary transition-colors"
              data-testid="dashboard-nav-link"
            >
              <LayoutDashboard size={20} />
              <span className="font-medium">Dashboard</span>
            </Link>

            <div className="flex items-center space-x-2 px-4 py-2 bg-background-subtle rounded-md">
              <User size={20} className="text-primary" />
              <span className="font-medium text-text-primary">{user?.name}</span>
              <span className="text-xs px-2 py-1 bg-secondary rounded-full text-secondary-foreground font-medium">
                {user?.role}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 text-text-secondary hover:text-status-deficiency-high transition-colors"
              data-testid="logout-button"
            >
              <LogOut size={20} />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};
