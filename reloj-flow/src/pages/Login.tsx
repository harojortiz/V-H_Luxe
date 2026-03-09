import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Watch, Loader2, User, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import logo from "@/assets/vx_luxe_brand.png";

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await login(username, password);
            navigate('/');
        } catch (error) {
            // Error handling in AuthContext
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center relative bg-[#FAFAF9] selection:bg-[#D4A574]/30">
            {/* Background Decorations - pointer-events-none is CRITICAL here */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-[#D4A574]/5 rounded-full blur-[120px]" />
                <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-[#D4A574]/5 rounded-full blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.02]"
                    style={{ backgroundImage: 'radial-gradient(#D4A574 0.5px, transparent 0.5px)', backgroundSize: '40px 40px' }} />
            </div>

            <main className="relative z-50 w-full max-w-[440px] px-6 py-12">
                {/* Login Card */}
                <div className="bg-white/90 backdrop-blur-3xl rounded-[3.5rem] p-10 md:p-14 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.08)] border border-white relative overflow-hidden animate-in fade-in zoom-in-95 duration-700">

                    {/* Silk accent line */}
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-[#D4A574]/40 to-transparent" />

                    {/* Branding */}
                    <div className="flex flex-col items-center mb-10">
                        <div className="w-56 h-48 flex items-center justify-center mb-4 group transition-all hover:scale-105 active:scale-95">
                            <img src={logo} alt="V&H Luxe Logo" className="w-full h-full object-contain" />
                        </div>
                    </div>

                    <div className="h-px w-full bg-gradient-to-r from-transparent via-[#D4A574]/15 to-transparent mb-10" />

                    <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                        <div className="space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="username" className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#707070] ml-1">Usuario</Label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0] group-focus-within:text-[#D4A574] transition-colors z-20" />
                                    <Input
                                        id="username"
                                        type="text"
                                        name="username"
                                        autoComplete="username"
                                        placeholder="Ingrese usuario"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                        disabled={isLoading}
                                        className="h-14 pl-12 bg-[#F6F6F5] border-none rounded-2xl focus-visible:ring-4 focus-visible:ring-[#D4A574]/10 transition-all text-base font-medium text-[#1A1A1A] placeholder:text-[#B0B0B0] relative z-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#707070] ml-1">Contraseña</Label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0] group-focus-within:text-[#D4A574] transition-colors z-20" />
                                    <Input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        disabled={isLoading}
                                        className="h-14 pl-12 pr-12 bg-[#F6F6F5] border-none rounded-2xl focus-visible:ring-4 focus-visible:ring-[#D4A574]/10 transition-all text-base font-medium text-[#1A1A1A] placeholder:text-[#B0B0B0] relative z-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A0A0A0] hover:text-[#D4A574] transition-colors z-20 outline-none"
                                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-14 bg-[#1A1A1A] text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-[11px] hover:bg-[#2D2D2D] transition-all shadow-[0_20px_40px_-10px_rgba(0,0,0,0.15)] active:scale-[0.98] flex items-center justify-center group mt-4 relative z-10"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span>Acceder</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </div>
                            )}
                        </Button>
                    </form>
                </div>

                {/* Minimal Footer */}
                <footer className="mt-10 text-center animate-in fade-in duration-1000 delay-500">
                    <p className="text-[9px] text-[#A0A0A0] font-bold uppercase tracking-[0.4em] flex items-center justify-center gap-2">
                        <span>V&H Luxe</span>
                        <span className="w-1 h-1 rounded-full bg-[#D4A574]/40" />
                        <span>{new Date().getFullYear()}</span>
                    </p>
                </footer>
            </main>
        </div>
    );
}
