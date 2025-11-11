
import { NextAuthOptions, DefaultSession } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import GoogleProvider from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { prisma } from "./db"

declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string
      role: string
      language: string
      theme: string
      riskProfile: string
      experienceLevel: string
    } & DefaultSession["user"]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
    language: string
    theme: string
    riskProfile: string
    experienceLevel: string
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        }
      }
    }),
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
            include: { preferences: true }
          })

          if (!user || !user.password) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
          if (!isPasswordValid) {
            return null
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            language: user.language,
            theme: user.theme,
            riskProfile: user.riskProfile,
            experienceLevel: user.experienceLevel,
          }
        } catch (error) {
          console.error("Auth error:", error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        // Allow linking Google account to existing verified user
        return true
      }
      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role || "USER"
        token.language = (user as any).language || "pt-BR"
        token.theme = (user as any).theme || "dark"
        token.riskProfile = (user as any).riskProfile || "balanced"
        token.experienceLevel = (user as any).experienceLevel || "beginner"
      }

      // If this is a Google sign-in, check if user exists in DB
      if (account?.provider === "google") {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email: user?.email || "" }
          })
          if (dbUser) {
            token.id = dbUser.id
            token.role = dbUser.role
            token.language = dbUser.language
            token.theme = dbUser.theme
            token.riskProfile = dbUser.riskProfile
            token.experienceLevel = dbUser.experienceLevel
          }
        } catch (error) {
          console.error("Error fetching user from database:", error)
        }
      }

      return token
    },
    async session({ session, token }) {
      session.user.id = token.id
      session.user.role = token.role
      session.user.language = token.language
      session.user.theme = token.theme
      session.user.riskProfile = token.riskProfile
      session.user.experienceLevel = token.experienceLevel
      return session
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
}
