import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'
import AuthPage from './pages/AuthPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import PracticePage from './pages/PracticePage.jsx'
import InterviewPage from './pages/InterviewPage.jsx'
import JobsPage from './pages/JobsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ProfilesPage from './pages/ProfilesPage.jsx'
import ProgressPage from './pages/ProgressPage.jsx'
import ResumePage from './pages/ResumePage.jsx'
import RoadmapPage from './pages/RoadmapPage.jsx'
import GuestWorkspace from './pages/GuestWorkspace.jsx'
import StudyHub from './pages/StudyHub.jsx'
import JobDiscovery from './pages/JobDiscovery.jsx'
import ResourceHub from './pages/ResourceHub.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import AtsCheckerPage from './pages/AtsCheckerPage.jsx'
import WorkspaceOrGuest from './layouts/WorkspaceOrGuest.jsx'
import AptitudePage from './pages/AptitudePage.jsx'
import AssistantPage from './pages/AssistantPage.jsx'
import NotesPage from './pages/NotesPage.jsx'
import CommunityNotesPage from './pages/CommunityNotesPage.jsx'

export default function App() {
  return <Routes>
    <Route path="/guest" element={<GuestWorkspace />} />
    <Route element={<WorkspaceOrGuest />}>
      <Route path="/study" element={<StudyHub />} />
      <Route path="/notes" element={<NotesPage />} />
      <Route path="/notes/community" element={<CommunityNotesPage />} />
      <Route path="/notes/:subject" element={<NotesPage />} />
      <Route path="/resources/:section" element={<ResourceHub />} />
      <Route path="/discover" element={<JobDiscovery />} />
      <Route path="/aptitude" element={<AptitudePage />} />
      <Route path="/aptitude/:category" element={<AptitudePage />} />
    </Route>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage />} />
    <Route element={<AppLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="resume" element={<ResumePage />} />
      <Route path="resume/ats" element={<AtsCheckerPage />} />
      <Route path="jobs" element={<JobsPage />} />
      <Route path="interview" element={<InterviewPage />} />
      <Route path="practice" element={<PracticePage />} />
      <Route path="practice/:slug" element={<PracticePage />} />
      <Route path="roadmap" element={<RoadmapPage />} />
      <Route path="progress" element={<ProgressPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="profiles" element={<ProfilesPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="assistant" element={<AssistantPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
