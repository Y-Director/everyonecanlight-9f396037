import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import Articles from "./pages/Articles.tsx";
import ArticleDetail from "./pages/ArticleDetail.tsx";
import Company from "./pages/Company.tsx";
import CompanyProject from "./pages/CompanyProject.tsx";
import LightingEquipment from "./pages/LightingEquipment.tsx";
import LightingEquipmentDetail from "./pages/LightingEquipmentDetail.tsx";
import EquipmentCompare from "./pages/EquipmentCompare.tsx";
import Learn from "./pages/Learn.tsx";
import Courses from "./pages/Courses.tsx";
import CourseDetail from "./pages/CourseDetail.tsx";
import CoursesAuth from "./pages/courses/CoursesAuth.tsx";

/** Keeps ?reference=… from older Paystack return links. */
const LegacyRentRedirect = () => {
  const { search, hash } = useLocation();
  return <Navigate to={`/light-house${search}${hash}`} replace />;
};
import ControlApps from "./pages/ControlApps.tsx";
import Masterclass from "./pages/Masterclass.tsx";
import RentEquipment from "./pages/RentEquipment.tsx";
import AdminLogin from "./pages/admin/AdminLogin.tsx";
import AdminRentals from "./pages/admin/AdminRentals.tsx";
import ContributorAuth from "./pages/contributors/ContributorAuth.tsx";
import ContributorDashboard from "./pages/contributors/ContributorDashboard.tsx";
import ContributorEditor from "./pages/contributors/ContributorEditor.tsx";
import { GAFFERSLAB_OPEN } from "./lib/gafferslab.ts";
import GaffersLabLayout from "./components/gafferslab/GaffersLabLayout.tsx";
import GaffersLabAuth from "./pages/gafferslab/GaffersLabAuth.tsx";
import GaffersLabDashboard from "./pages/gafferslab/GaffersLabDashboard.tsx";
import GaffersLabModule from "./pages/gafferslab/GaffersLabModule.tsx";
import GaffersLabLesson from "./pages/gafferslab/GaffersLabLesson.tsx";
import GaffersLabAssessment from "./pages/gafferslab/GaffersLabAssessment.tsx";
import RentalTerms from "./pages/RentalTerms";
import Privacy from "./pages/Privacy.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import Unsubscribe from "./pages/Unsubscribe.tsx";
import NotFound from "./pages/NotFound.tsx";
import StarlightWidget from "./components/StarlightWidget.tsx";

const queryClient = new QueryClient();

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);
  return null;
};

/** contributors.everyonecanlight.co serves the contributor portal at its root. */
const SubdomainRedirect = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const host = window.location.hostname;
    if (!host.startsWith("contributors.")) return;
    if (pathname.startsWith("/contributors")) return;
    // Only map contributor-portal paths onto the subdomain; anything else belongs to the main site.
    if (pathname === "/reset-password") return;
    if (pathname === "/" || pathname === "/auth" || pathname.startsWith("/editor/")) {
      navigate(`/contributors${pathname === "/" ? "" : pathname}`, { replace: true });
      return;
    }
    window.location.replace(
      `${window.location.protocol}//${host.replace(/^contributors\./, "")}${pathname}${window.location.search}${window.location.hash}`
    );
  }, [pathname, navigate]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <SubdomainRedirect />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/:slug" element={<ArticleDetail />} />
          <Route path="/company" element={<Company />} />
          <Route path="/company/:slug" element={<CompanyProject />} />
          <Route path="/light-house" element={<RentEquipment />} />
          <Route path="/rent-equipment" element={<LegacyRentRedirect />} />
          <Route path="/lighting-equipment" element={<LightingEquipment />} />
          <Route path="/lighting-equipment/compare" element={<EquipmentCompare />} />
          <Route path="/lighting-equipment/:slug" element={<LightingEquipmentDetail />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/auth" element={<CoursesAuth />} />
          <Route path="/courses/:slug" element={<CourseDetail />} />
          <Route path="/control-apps" element={<ControlApps />} />
          <Route path="/masterclass" element={<Masterclass />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/rentals" element={<AdminRentals />} />
          <Route path="/contributors" element={<ContributorDashboard />} />
          <Route path="/contributors/auth" element={<ContributorAuth />} />
          <Route path="/contributors/editor/:id" element={<ContributorEditor />} />
          {GAFFERSLAB_OPEN ? (
            <>
              <Route path="/gafferslab/auth" element={<GaffersLabAuth />} />
              <Route path="/gafferslab" element={<GaffersLabLayout />}>
                <Route index element={<GaffersLabDashboard />} />
                <Route path="modules/:position" element={<GaffersLabModule />} />
                <Route path="modules/:position/assessment" element={<GaffersLabAssessment />} />
                <Route path="lessons/:lessonId" element={<GaffersLabLesson />} />
              </Route>
            </>
          ) : (
            <Route path="/gafferslab/*" element={<Navigate to="/learn?tab=gafferslab" replace />} />
          )}
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/rental-terms" element={<RentalTerms />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <StarlightWidget />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
