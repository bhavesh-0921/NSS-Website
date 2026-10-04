import { Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/layout/Layout';
import { RequireAuth, RequireRole } from './components/auth/Guards';

import Home from './pages/Home';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Donate from './pages/donate/Donate';
import DonationStatus from './pages/donate/DonationStatus';
import Initiatives from './pages/Initiatives';
import CampaignLanding from './pages/campaigns/CampaignLanding';
import CampaignRegister from './pages/campaigns/CampaignRegister';
import CampaignStatus from './pages/campaigns/CampaignStatus';
import About from './pages/About';
import Gallery from './pages/Gallery';
import Reports from './pages/Reports';
import Login from './pages/Login';
import NotFound from './pages/NotFound';

import StudentLayout from './pages/student/StudentLayout';
import StudentDashboard from './pages/student/StudentDashboard';
import Profile from './pages/student/Profile';
import MyEvents from './pages/student/MyEvents';
import Impact from './pages/student/Impact';
import Achievements from './pages/student/Achievements';

import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminEvents from './pages/admin/AdminEvents';
import AdminEventForm from './pages/admin/AdminEventForm';
import AdminParticipants from './pages/admin/AdminParticipants';
import AdminCampaign from './pages/admin/AdminCampaign';
import AdminCampaigns from './pages/admin/AdminCampaigns';
import AdminContributions from './pages/admin/AdminContributions';
import AdminDonations from './pages/admin/AdminDonations';
import AdminImpact from './pages/admin/AdminImpact';
import AdminStudents from './pages/admin/AdminStudents';
import AdminReports from './pages/admin/AdminReports';
import AdminMedia from './pages/admin/AdminMedia';
import AdminSiteContent from './pages/admin/AdminSiteContent';

// route → tab title, first match wins (order matters for dynamic segments)
const TITLES = [
  ['/', 'NSS MMMUT — Not Me But You'],
  ['/events/create', 'Create event — NSS MMMUT'],
  ['/events/:id/edit', 'Edit event — NSS MMMUT'],
  ['/events/:id/participants', 'Participants — NSS MMMUT'],
  ['/events/:slug/donate/status', 'Pledge status — NSS MMMUT'],
  ['/events/:slug/donate', 'Donate — NSS MMMUT'],
  ['/events/:slug', 'Event — NSS MMMUT'],
  ['/events', 'Events — NSS MMMUT'],
  ['/campaigns/:slug/register', 'Contribute — NSS MMMUT'],
  ['/campaigns/:slug/status', 'My status — NSS MMMUT'],
  ['/campaigns/:slug', 'Campaign — NSS MMMUT'],
  ['/admin', 'Operations — NSS MMMUT'],
  ['/student', 'My record — NSS MMMUT'],
  ['/gallery', 'Gallery — NSS MMMUT'],
  ['/reports', 'Reports — NSS MMMUT'],
  ['/about', 'About — NSS MMMUT'],
  ['/login', 'Student login — NSS MMMUT'],
];

function matchTitle(pathname) {
  for (const [pattern, title] of TITLES) {
    const regex = new RegExp(`^${pattern.replace(/:[a-z]+/g, '[^/]+')}/?$`);
    if (regex.test(pathname)) return title;
  }
  return 'NSS MMMUT — Not Me But You';
}

function DocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = matchTitle(pathname);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <DocumentTitle />
      <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:slug" element={<EventDetail />} />
          {/* AAYANSH'26 donation drive — deliberately public, no sign-in */}
          <Route path="/events/:slug/donate" element={<Donate />} />
          <Route path="/events/:slug/donate/status" element={<DonationStatus />} />
        <Route path="/initiatives" element={<Initiatives />} />
        <Route path="/initiatives/:slug" element={<CampaignLanding />} />
        <Route path="/campaigns/:slug" element={<CampaignLanding />} />
        <Route
          path="/campaigns/:slug/register"
          element={
            <RequireAuth>
              <CampaignRegister />
            </RequireAuth>
          }
        />
        <Route
          path="/campaigns/:slug/status"
          element={
            <RequireAuth>
              <CampaignStatus />
            </RequireAuth>
          }
        />
        <Route path="/about" element={<About />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/student"
          element={
            <RequireAuth>
              <StudentLayout />
            </RequireAuth>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="events" element={<MyEvents />} />
          <Route path="impact" element={<Impact />} />
          <Route path="achievements" element={<Achievements />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireRole>
              <AdminLayout />
            </RequireRole>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="site" element={<AdminSiteContent />} />
          <Route path="media" element={<AdminMedia />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="events/create" element={<AdminEventForm />} />
          <Route path="events/:id/edit" element={<AdminEventForm />} />
          <Route path="events/:id/participants" element={<AdminParticipants />} />
          <Route path="campaigns" element={<AdminCampaigns />} />
          <Route path="campaigns/:slug" element={<AdminCampaign />} />
          <Route path="contributions" element={<AdminContributions />} />
          <Route path="donations" element={<AdminDonations />} />
          <Route path="impact" element={<AdminImpact />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
      </Routes>
    </>
  );
}
