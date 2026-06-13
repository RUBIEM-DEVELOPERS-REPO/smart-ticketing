import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, email, password } = body;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { success: false, error: 'Authentication service not configured' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    if (action === 'login') {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 401 }
        );
      }

      // Fetch user profile
      if (data.user) {
        const { data: profile, error: profileError } = await supabase
          .from('auth_users')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profileError) {
          return NextResponse.json(
            { success: false, error: 'Failed to load user profile' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          user: {
            id: profile.id,
            email: profile.email,
            user_type: profile.user_type,
            full_name: profile.full_name,
          },
        });
      }
    }

    if (action === 'signup') {
      const { fullName, userType } = body;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 400 }
        );
      }

      if (data.user) {
        // Create user profile
        const { data: profile, error: profileError } = await supabase
          .from('auth_users')
          .insert({
            id: data.user.id,
            email,
            full_name: fullName,
            user_type: userType,
          })
          .select()
          .single();

        if (profileError) {
          return NextResponse.json(
            { success: false, error: 'Failed to create user profile' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          user: {
            id: profile.id,
            email: profile.email,
            user_type: profile.user_type,
            full_name: profile.full_name,
          },
        });
      }
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
