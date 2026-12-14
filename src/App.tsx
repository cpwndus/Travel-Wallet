
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Plane, LoaderCircle } from 'lucide-react'

import { supabase } from './lib/supabase'
import TravelApp from './TravelApp'

import './Auth.css'

export default function App() {
  const [session, setSession] =
    useState<Session | null>(null)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const { data } =
      supabase.auth.onAuthStateChange(
        (_event, currentSession) => {
          setSession(currentSession)
          setLoading(false)
          setBusy(false)
        }
      )

    return () => {
      data.subscription.unsubscribe()
    }
  }, [])

  const loginWithGoogle = async () => {
    setError('')
    setBusy(true)

    try {
      const { error } =
        await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
          },
        })

      if (error) throw error
    } catch (err) {
      console.error(err)
      setError('구글 로그인에 실패했습니다.')
      setBusy(false)
    }
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut({
      scope: 'local',
    })

    if (error) throw error
  }

  if (loading) {
    return (
      <div className="auth-screen">
        <LoaderCircle
          size={36}
          className="auth-spinner"
        />

        <p>Travel Wallet을 불러오는 중...</p>
      </div>
    )
  }

  if (session) {
    return (
      <TravelApp
        key={session.user.id}
        userId={session.user.id}
        email={session.user.email}
        onLogout={logout}
      />
    )
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">
          <Plane size={35} />
        </div>

        <h1>Travel Wallet</h1>

        <span className="auth-subtitle">
          Your journey, organized.
        </span>

        <div className="auth-description">
          <h2>모든 여행을 한곳에.</h2>

          <p>
            여행 계획부터 일정과 예약 관리까지,
            어디서든 나의 여행을 함께하세요.
          </p>
        </div>

        <button
          className="auth-google-button"
          onClick={loginWithGoogle}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle
              size={20}
              className="auth-spinner"
            />
          ) : (
            <svg
              width="21"
              height="21"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M43.6 24.5c0-1.4-.1-2.8-.4-4.2H24v8h11a9.4 9.4 0 0 1-4.1 6.1v5.2h6.7c3.9-3.6 6-8.8 6-15.1z"
              />
              <path
                fill="#34A853"
                d="M24 44c5.5 0 10.1-1.8 13.7-4.4l-6.7-5.2c-1.9 1.3-4.3 2-7 2-5.3 0-9.8-3.6-11.4-8.5H5.7v5.4A20 20 0 0 0 24 44z"
              />
              <path
                fill="#FBBC05"
                d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.4H5.7a20 20 0 0 0 0 18.6z"
              />
              <path
                fill="#EA4335"
                d="M24 11.7c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 5.7 14.7l6.9 5.4C14.2 15.3 18.7 11.7 24 11.7z"
              />
            </svg>
          )}

          {busy
            ? '로그인 중...'
            : 'Google로 계속하기'}
        </button>

        {error && (
          <p className="auth-error">
            {error}
          </p>
        )}

        <p className="auth-notice">
          처음 로그인하면 계정이 자동으로 생성됩니다.
        </p>
      </div>

      <footer className="auth-footer">
        © 2026 Travel Wallet
      </footer>
    </div>
  )
}
