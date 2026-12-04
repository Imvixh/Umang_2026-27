import LoginForm from "@/components/admin/LoginForm";
import { missingPublicKeys } from "@/lib/config";

export default function AdminLoginPage() {
  const missing = missingPublicKeys();
  return <LoginForm configured={missing.length === 0} missingKeys={missing} />;
}
