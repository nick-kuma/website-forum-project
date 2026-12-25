
"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type UsernameStatus =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "error";

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");

  const [usernameStatus, setUsernameStatus] =
    useState<UsernameStatus>("idle");

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const usernameRegex = /^[A-Za-z0-9_]{3,24}$/;


  // Check whether the username is available.
  async function checkUsername(value: string) {
    const cleanUsername = value.trim();

    if (!usernameRegex.test(cleanUsername)) {
      setUsernameStatus("idle");
      return false;
    }

    setUsernameStatus("checking");

    const supabase = createClient();

    const { data, error } = await supabase.rpc(
      "is_username_available",
      {
        p_username: cleanUsername,
      }
    );

    if (error) {
      console.error("Username check error:", error);
      setUsernameStatus("error");
      throw error;
    }

    setUsernameStatus(data ? "available" : "taken");

    return data === true;
  }


  // Sign up.
  const handleSignUp = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError(null);

    const cleanUsername = username.trim();

    // Validate username.
    if (!usernameRegex.test(cleanUsername)) {
      setError(
        "Username must be 3–24 characters and contain only letters, numbers, and underscores."
      );
      return;
    }

    // Validate passwords.
    if (password !== repeatPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      // Check username availability again before signup.
      const available = await checkUsername(cleanUsername);

      if (!available) {
        setError("That username is already taken.");
        return;
      }

      // Create account and pass username to the database trigger.
      const { error: signupError } =
        await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/protected`,
            data: {
              username: cleanUsername,
            },
          },
        });

      if (signupError) throw signupError;

      router.push("/auth/sign-up-success");

    } catch (error: unknown) {
      console.error("Signup error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "An error occurred while creating your account."
      );

    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">
            Sign up
          </CardTitle>

          <CardDescription>
            Create a new account
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-6">

              {/* Username */}
              <div className="grid gap-2">
                <Label htmlFor="username">
                  Username
                </Label>

                <Input
                  id="username"
                  type="text"
                  placeholder="e.g. nick_kuma"
                  required
                  minLength={3}
                  maxLength={24}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameStatus("idle");
                  }}
                  onBlur={() => {
                    if (usernameRegex.test(username.trim())) {
                      checkUsername(username).catch(() => {});
                    }
                  }}
                />

                <p className="text-xs text-muted-foreground">
                  This is your public name. Use 3–24 letters,
                  numbers, or underscores.
                </p>

                {usernameStatus === "checking" && (
                  <p className="text-xs text-muted-foreground">
                    Checking username...
                  </p>
                )}

                {usernameStatus === "available" && (
                  <p className="text-xs text-green-600">
                    Username is available!
                  </p>
                )}

                {usernameStatus === "taken" && (
                  <p className="text-xs text-red-500">
                    This username is already taken.
                  </p>
                )}

                {usernameStatus === "error" && (
                  <p className="text-xs text-red-500">
                    Couldn't check availability. Please try again.
                  </p>
                )}
              </div>


              {/* Email */}
              <div className="grid gap-2">
                <Label htmlFor="email">
                  Email
                </Label>

                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>


              {/* Password */}
              <div className="grid gap-2">
                <Label htmlFor="password">
                  Password
                </Label>

                <Input
                  id="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>


              {/* Repeat password */}
              <div className="grid gap-2">
                <Label htmlFor="repeat-password">
                  Repeat Password
                </Label>

                <Input
                  id="repeat-password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                />
              </div>


              {/* Error */}
              {error && (
                <p className="text-sm text-red-500">
                  {error}
                </p>
              )}


              {/* Submit */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading
                  ? "Creating an account..."
                  : "Sign up"}
              </Button>

            </div>

            <div className="mt-4 text-center text-sm">
              Already have an account?{" "}
              <Link
                href="/auth/login"
                className="underline underline-offset-4"
              >
                Login
              </Link>
            </div>

          </form>
        </CardContent>
      </Card>
    </div>
  );
}
