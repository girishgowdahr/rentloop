import { Link } from 'react-router-dom';
import { Repeat, ShieldCheck, Mail, MapPin, Phone } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <Link to="/" className="flex items-center gap-2 text-white mb-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-900 flex items-center justify-center">
              <Repeat className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="font-display font-bold text-lg">
              Rent<span className="text-emerald-400">Loop</span>
            </span>
          </Link>
          <p className="text-sm text-slate-400 leading-relaxed">
            Real-time peer-to-peer rental marketplace with intelligent conflict-free booking,
            escrow-backed deposits, and neighborhood pickup discovery.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            MCA PBL Academic Edition (Test Mode)
          </div>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">
            Marketplace
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <Link to="/explore" className="hover:text-white transition">
                Browse All Gear
              </Link>
            </li>
            <li>
              <Link to="/explore?category=cameras-photography" className="hover:text-white transition">
                Cameras & DSLR Kits
              </Link>
            </li>
            <li>
              <Link to="/explore?category=laptops-computers" className="hover:text-white transition">
                Laptops & Workstations
              </Link>
            </li>
            <li>
              <Link to="/explore?category=travel-camping" className="hover:text-white transition">
                Travel & Camping Gear
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">
            Platform Roles
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <Link to="/register" className="hover:text-white transition">
                Rent as a Member
              </Link>
            </li>
            <li>
              <Link to="/register?role=owner" className="hover:text-white transition">
                Become a Verified Owner
              </Link>
            </li>
            <li>
              <Link to="/explore?view=map" className="hover:text-white transition">
                Interactive Map Discovery
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition">
                Sign In to Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">
            Contact & Support
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>RVCE Campus, Mysuru Road, Bengaluru</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>support@rentloop.demo</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>+91 80 4000 2026 (Demo)</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RentLoop Peer-to-Peer Rental Marketplace. Built with MERN Stack, Socket.IO & OpenStreetMap.
      </div>
    </footer>
  );
};
