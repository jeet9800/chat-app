import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Loader2, Mail } from "lucide-react";
import AuthImagePattern from "../components/AuthImagePattern";

const VerificationPage = () => {
  const [code, setCode] = useState("");
  const { verifyEmail, isVerifying, logout } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    verifyEmail(code);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* left side */}
      <div className="flex justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          {/* LOGO */}
          <div className="text-center mb-8">
            <div className="flex flex-col items-center gap-2 group">
              <div
                className="size-12 rounded-xl bg-primary/10 flex items-center justify-center 
              group-hover:bg-primary/20 transition-colors"
              >
                <Mail className="size-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mt-2">Verify Your Email</h1>
              <p className="text-base-content/60">
                We've sent a 6-digit code to your email address.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Verification Code</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="size-5 text-base-content/40" />
                </div>
                <input
                  type="text"
                  className={`input input-bordered w-full pl-10`}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={isVerifying || code.length !== 6}>
              {isVerifying ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify Email"
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-base-content/60">
              Wrong account?{" "}
              <button onClick={logout} className="link link-primary">
                Logout
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* right side */}
      <AuthImagePattern
        title="Secure your account"
        subtitle="Verify your identity to get started with chatting."
      />
    </div>
  );
};
export default VerificationPage;
