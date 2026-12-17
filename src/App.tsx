import './App.css';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import ROUTES from './routes.ts';
import PrivacyPolicy from './pages/privacyPolicy/PrivacyPolicy.tsx';
import TermsOfService from './pages/tos/TOS.tsx';
import { getInitiativesList } from './services/merchantService.ts';
import { setInitiativesList } from './redux/slices/initiativesSlice.ts';
import { useAppDispatch } from './redux/hooks.ts';
import { initI18n } from './locale';
import { useEffect, useState } from 'react';
import { useAuth } from './contexts/AuthContext.tsx';
import WithInitiativeGuard from './decorators/withInitiativeGuard.tsx';
import TOSLayout from './components/TOSLayout/TOSLayout';
import useTCAgreement from './hooks/useTCAgreement.ts';
import TOSAcceptance from './pages/TOSAcceptance/TOSAcceptance.tsx';
import { initiativeConfigMap } from './hooks/useScopedTranslation.ts';
import { routesConfig } from './utils/routesConfig.tsx';

function App() {
  const { isAuthenticated, token } = useAuth()
  const [isLoaded, setIsLoaded] = useState(false)
  const dispatch = useAppDispatch()
  const location = useLocation();
  const { isTOSAccepted, acceptTOS, firstAcceptance } = useTCAgreement();

  useEffect(() => {
    if (isLoaded) {
      return
    }
    const initializeApp = async () => {
      if (!isAuthenticated || !token) {
        await initI18n([]).finally(() => setIsLoaded(true))
      } else {
        try {
          const data = await getInitiativesList();
          dispatch(setInitiativesList(data.initiatives));
          const namespaces = data.initiatives.map(({ initiativeId }) => initiativeConfigMap?.[initiativeId])
          await initI18n(namespaces);
        } catch {
          await initI18n([])
        } finally {
          setIsLoaded(true)
        }
      }
    }
    initializeApp();
  }, [dispatch, isAuthenticated, isLoaded, token])

  if (!isLoaded) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Caricamento...</div>;
  }

  if (
    isTOSAccepted === false &&
    location.pathname !== ROUTES.PRIVACY_POLICY &&
    location.pathname !== ROUTES.TOS
  ) {
    return (
      <TOSAcceptance
        acceptTOS={acceptTOS}
        privacyRoute={ROUTES.PRIVACY_POLICY}
        tosRoute={ROUTES.TOS}
        firstAcceptance={firstAcceptance}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Routes>
        {/* Public routes */}
        <Route
          path={ROUTES.PRIVACY_POLICY}
          element={
            <TOSLayout>
              <PrivacyPolicy />
            </TOSLayout>
          }
        />
        <Route
          path={ROUTES.TOS}
          element={
            <TOSLayout>
              <TermsOfService />
            </TOSLayout>
          }
        />

        {/* Protected routes */}
        <Route
          path={ROUTES.HOME}
          element={
            <ProtectedRoute>
              <Layout>
                <Navigate to={ROUTES.INITIATIVES_LIST} />
              </Layout>
            </ProtectedRoute>
          }
        />
        {routesConfig.map(({ key, route, render }) => (
          <Route key={key} path={route} element={
            <ProtectedRoute>
              <Layout>
                <WithInitiativeGuard route={key}>{render()}</WithInitiativeGuard>
              </Layout>
            </ProtectedRoute>
          } />
        ))}
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <Layout>
                <Navigate to={ROUTES.INITIATIVES_LIST} replace />
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
