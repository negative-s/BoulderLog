import { Outlet, ScrollRestoration, createBrowserRouter } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { ToastHost } from './components/ToastHost'
import { GymDetailPage } from './pages/GymDetailPage'
import { GymsPage } from './pages/GymsPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'

/** The page frame: header, the current page in <main>, footer, and the toast messages. */
function Layout() {
  return (
    <>
      <a href="#content" className="skip-link">
        Pereiti prie turinio
      </a>
      <Header />
      <main id="content" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <ToastHost />
      <ScrollRestoration />
    </>
  )
}

/** Every page of the app and its URL. */
export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <GymsPage /> },
      { path: '/gyms/:gymId', element: <GymDetailPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/users/:userId', element: <ProfilePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
