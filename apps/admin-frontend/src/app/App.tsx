import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";

/* ============================================
   CONTEXT
============================================ */

import { AuthProvider } from "@/context/AuthContext";

/* ============================================
   GUARDS
============================================ */

import ProtectedRoute from "@/components/ProtectedRoute";

/* ============================================
   LAYOUT
============================================ */

import AdminLayout from "@/layout/AdminLayout";

/* ============================================
   AUTH
============================================ */

import LoginPage from "@/pages/auth/Login";
import ForgotPassword from "@/pages/auth/ForgotPassword";

/* ============================================
   DASHBOARD
============================================ */

import Dashboard from "@/pages/dashboard/Dashboard";

/* ============================================
   PRODUCTS
============================================ */

import LaptopsPage from "@/pages/products/laptops";
import PCsPage from "@/pages/products/pc-parts";

/* ============================================
   PHONE WORKSPACE
============================================ */

import BrandsPage from "@/pages/products/phones/brands";
import ModelsPage from "@/pages/products/phones/models";
import PhoneImagesPage from "@/pages/products/phones/images";
import PhoneEditorPage from "@/pages/products/phones/editor";
import BasicInfoPage from "@/pages/products/phones/basic-info";
import SpecOrganizerPage from "@/pages/products/phones/spec-organizer";
import PhoneCardImagePage from "@/pages/products/phones/card-image";

/* ============================================
   ACCOUNT
============================================ */

import UserProfilePage from "@/pages/user-profile";

/* ============================================
   SETTINGS
============================================ */

import SettingsOverview from "@/pages/settings/SettingsOverview";
import SecuritySettings from "@/pages/settings/SecuritySettings";
import DatabaseSettings from "@/pages/settings/DatabaseSettings";

/* ============================================
   CREATE MODEL REDIRECT
============================================ */

function CreatePhoneModelRedirect() {
  const location = useLocation();

  return (
    <Navigate
      to={`/admin/products/phones/basic-info/new${location.search}`}
      replace
    />
  );
}

/* ============================================
   APP
============================================ */

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* ROOT */}

        <Route
          path="/"
          element={
            <Navigate
              to="/admin/dashboard"
              replace
            />
          }
        />

        {/* AUTH */}

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        {/* ADMIN */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          {/* DASHBOARD */}

          <Route
            path="dashboard"
            element={<Dashboard />}
          />

          {/* ============================================
              ACCOUNT
          ============================================ */}

          <Route
            path="user-profile"
            element={<UserProfilePage />}
          />

          {/* ============================================
              PHONE MODULE
          ============================================ */}

          <Route
            path="products/phones"
            element={<BrandsPage />}
          />

          <Route
            path="products/phones/models"
            element={<ModelsPage />}
          />

          <Route
            path="products/phones/images"
            element={<PhoneImagesPage />}
          />

          {/* New phone model starts from the shared
              Basic Information editor. */}

          <Route
            path="products/phones/create"
            element={
              <CreatePhoneModelRedirect />
            }
          />

          <Route
            path="products/phones/editor/:modelId"
            element={<PhoneEditorPage />}
          />

          <Route
            path="products/phones/basic-info/:modelId"
            element={<BasicInfoPage />}
          />

          <Route
            path="products/phones/spec-organizer/:modelId"
            element={<SpecOrganizerPage />}
          />

          <Route
            path="products/phones/card-image/:modelId"
            element={<PhoneCardImagePage />}
          />

          {/* ============================================
              OTHER PRODUCTS
          ============================================ */}

          <Route
            path="products/laptops"
            element={<LaptopsPage />}
          />

          <Route
            path="products/pcs"
            element={<PCsPage />}
          />

          {/* ============================================
              SETTINGS
          ============================================ */}

          <Route path="settings">
            {/* /admin/settings has its own overview page.
                Each settings subpage also has its own nested
                route and component. */}
            <Route
              index
              element={<SettingsOverview />}
            />

            {/* The profile moved to its own page. Keep the old
                settings URL working for existing bookmarks. */}
            <Route
              path="account"
              element={
                <Navigate
                  to="/admin/user-profile"
                  replace
                />
              }
            />

            <Route
              path="security"
              element={<SecuritySettings />}
            />

            <Route
              path="database"
              element={<DatabaseSettings />}
            />
          </Route>
        </Route>

        {/* FALLBACK */}

        <Route
          path="*"
          element={
            <Navigate
              to="/admin/dashboard"
              replace
            />
          }
        />
      </Routes>

      <Toaster
        position="top-right"
        theme="light"
        richColors
        closeButton
        duration={3500}
      />
    </AuthProvider>
  );
}