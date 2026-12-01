
function Navbar() {
  return (
    <nav className="w-full px-8 py-5 flex items-center justify-between border-b border-white/10">
      {/* Logo */}
      <div className="text-2xl font-bold text-white">
        FairShare<span className="text-cyan-400"> AI</span>
      </div>

      {/* Navigation Links */}
      <div className="flex items-center gap-8 text-sm text-slate-300">
        <a href="#home" className="hover:text-cyan-400 transition">
          Home
        </a>
        <a href="#features" className="hover:text-cyan-400 transition">
          Features
        </a>
        <a href="#how-it-works" className="hover:text-cyan-400 transition">
          How It Works
        </a>
      </div>

      {/* Get Started Button */}
      <a
        href="#get-started"
        className="px-5 py-2 rounded-lg bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 transition"
      >
        Get Started
      </a>
    </nav>
  )
}

export default Navbar
