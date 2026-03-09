import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import { Suspense } from "react";
import LoadingFallback from "./LoadingFallback";
import {
  Home,
  ShoppingCart,
  Users,
  Package,
  Moon,
  Sun,
  Settings,
  User,
  UserCog,
  LogOut,
  Bell,
  Search,
  Plus,
  Menu,
  Shield,
  ClipboardList
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import logo from "@/assets/vx_luxe_brand.png";
import { GlobalSearch } from "./GlobalSearch";
import { useTheme } from "next-themes";
import { Input } from "./ui/input";

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { setTheme, theme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const navItems = [
    { path: "/", icon: Home, label: "Inicio" },
    { path: "/clientes", icon: Users, label: "Clientes" },
    { path: "/productos", icon: Package, label: "Inventario" },
    { path: "/ventas", icon: ShoppingCart, label: "Ventas" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300 relative overflow-hidden">
      {/* Liquid Glass Dynamic Background ambient orbs */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[70%] h-[70%] bg-accent/10 rounded-full blur-[150px] animate-pulse duration-[10s]" />
        <div className="absolute top-[30%] -right-[20%] w-[60%] h-[80%] bg-accent/10 rounded-full blur-[150px] animate-pulse duration-[15s]" />
        <div className="absolute -bottom-[20%] left-[20%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05]"
          style={{ backgroundImage: 'radial-gradient(currentColor 1.5px, transparent 1.5px)', backgroundSize: '60px 60px' }} />
      </div>

      <div className="relative z-10 flex flex-col flex-1">
        {/* Top Header Section */}
        <header className="h-20 flex items-center justify-between px-6 border-b border-white/30 dark:border-white/10 bg-white/20 dark:bg-black/10 backdrop-blur-2xl sticky top-0 z-50">
          <div className="flex items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden h-10 w-10">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0 bg-white dark:bg-slate-900 border-r-border/40">
                <div className="p-6 border-b border-border/40">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden">
                      <img src={logo} alt="Logo" className="w-full h-full object-contain" />
                    </div>
                    <h2 className="text-lg font-bold tracking-tight uppercase">V&H Luxe</h2>
                  </div>
                </div>
                <nav className="flex flex-col p-4 gap-2">
                  {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link key={item.path} to={item.path}>
                        <Button
                          variant="ghost"
                          className={cn(
                            "w-full justify-start h-12 px-4 rounded-xl text-sm font-bold uppercase tracking-wider transition-all",
                            isActive
                              ? "bg-accent/10 text-accent shadow-sm"
                              : "text-muted-foreground hover:bg-secondary"
                          )}
                        >
                          <item.icon className={cn("w-5 h-5 mr-3", isActive ? "text-accent" : "text-muted-foreground")} />
                          {item.label}
                        </Button>
                      </Link>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>

            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 hidden xs:flex">
                <img
                  src={`${logo}?t=${Date.now()}`}
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 dark:from-white dark:to-slate-400 bg-clip-text text-transparent uppercase">
                  V&H Luxe
                </h1>
                <p className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase font-medium leading-none">Alta Relojería</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.dispatchEvent(new CustomEvent('open-global-search'))}
              className="h-10 w-10 rounded-full hover:bg-secondary group transition-all liquid-glass-hover"
              title="Buscador Global (⌘K)"
            >
              <Search className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
            </Button>

            <TooltipProvider delayDuration={400}>
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-10 w-10 p-0 rounded-full hover:bg-secondary relative group transition-all liquid-glass-hover">
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-border group-hover:border-accent/40 transition-colors">
                          <User className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
                        </div>
                        {user?.role === 'ADMIN' && (
                          <span className="absolute bottom-1 right-1 w-2 h-2 bg-accent rounded-full border-2 border-white dark:border-slate-900 shadow-sm" />
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" align="end" className="p-0 overflow-hidden rounded-xl border-white/10 shadow-xl">
                    <div className="px-4 py-3 bg-primary/95 backdrop-blur-md text-primary-foreground min-w-[160px]">
                      <p className="text-xs font-black tracking-wider uppercase text-accent">
                        {user?.role === 'ADMIN' ? '★ Administrador' : '● Operador'}
                      </p>
                      <p className="text-sm font-bold mt-0.5 whitespace-nowrap">{user?.name}</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="w-64 mt-2 rounded-xl p-2 border-border shadow-xl bg-popover/95 backdrop-blur-xl">
                  <DropdownMenuLabel className="px-3 py-3">
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold">{user?.name}</p>
                        {user?.role === 'ADMIN' && (
                          <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-bold uppercase tracking-widest text-center">Admin</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-medium truncate">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="mx-1 my-2" />

                  {/* Cambio de Tema - Como MenuItem para cerrar automáticamente */}
                  <DropdownMenuItem onClick={toggleTheme} className="rounded-lg cursor-pointer py-2.5 focus:bg-secondary/50">
                    {theme === 'light' ? <Moon className="w-4 h-4 mr-3 text-muted-foreground" /> : <Sun className="w-4 h-4 mr-3 text-accent" />}
                    <span className="font-bold text-xs uppercase tracking-widest">Modo {theme === 'light' ? 'Oscuro' : 'Claro'}</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild className="rounded-lg cursor-pointer py-2.5 focus:bg-secondary/50">
                    <Link to="/profile">
                      <UserCog className="w-4 h-4 mr-3 text-muted-foreground" />
                      <span className="font-bold text-xs uppercase tracking-widest">Mi Perfil</span>
                    </Link>
                  </DropdownMenuItem>

                  {user?.role === 'ADMIN' && (
                    <>
                      <DropdownMenuItem asChild className="rounded-lg cursor-pointer py-2.5 focus:bg-secondary/50">
                        <Link to="/usuarios">
                          <Shield className="w-4 h-4 mr-3 text-muted-foreground" />
                          <span className="font-bold text-xs uppercase tracking-widest">Usuarios</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="rounded-lg cursor-pointer py-2.5 focus:bg-secondary/50">
                        <Link to="/historial">
                          <ClipboardList className="w-4 h-4 mr-3 text-muted-foreground" />
                          <span className="font-bold text-xs uppercase tracking-widest">Historial</span>
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator className="mx-1 my-2" />
                  <DropdownMenuItem onClick={logout} className="rounded-lg cursor-pointer py-2.5 text-red-600 focus:text-red-700 focus:bg-red-50">
                    <LogOut className="w-4 h-4 mr-3" />
                    <span className="font-bold text-xs uppercase tracking-widest">Cerrar Sesión</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TooltipProvider>
          </div>
        </header>

        {/* Navigation Sub-header (Tabs) */}
        <div className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/30 dark:border-white/10 bg-white/10 dark:bg-black/5 backdrop-blur-xl relative z-10">
          <nav className="flex items-center gap-1 bg-secondary/30 p-1 rounded-full w-fit overflow-x-auto no-scrollbar max-w-full">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} className="shrink-0">
                  <Button
                    variant="ghost"
                    className={cn(
                      "h-9 px-4 sm:px-6 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-200 liquid-glass-hover",
                      isActive
                        ? "bg-background shadow-sm text-primary"
                        : "text-muted-foreground hover:text-primary hover:bg-background/50"
                    )}
                  >
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>

          <Button
            onClick={() => navigate(`${location.pathname === '/' ? '/ventas' : location.pathname}?action=new`)}
            className="luxe-button-gold rounded-full h-10 px-6 gap-2 text-xs w-full sm:w-auto liquid-glass-hover"
          >
            <Plus className="w-4 h-4" />
            <span>
              {location.pathname === '/ventas' ? 'Nueva Venta' :
                location.pathname === '/productos' ? 'Nuevo Producto' :
                  location.pathname === '/' ? 'Nueva Venta' : 'Nuevo Cliente'}
            </span>
          </Button>
        </div>

        {/* Main Content Area */}
        <main className="flex-1 px-6 pb-12 overflow-y-auto custom-scrollbar relative z-10">
          <div className="max-w-[1600px] mx-auto py-8">
            <Suspense fallback={<LoadingFallback />}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </div>
        </main>
      </div>
      <GlobalSearch />
    </div>
  );
}
