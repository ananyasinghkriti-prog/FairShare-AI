
import Navbar from './components/NavBar'
import Dashboard from './components/Dashboard'
function App() {
  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />

      <main
        id="home"
        className="min-h-[80vh] flex flex-col items-center justify-center text-center px-6"
      >
        <p className="text-cyan-400 text-sm font-semibold tracking-widest uppercase mb-4">
          Fairer Teamwork Starts Here
        </p>

        <h1 className="text-5xl md:text-7xl font-bold text-white">
          Your Work.
          <span className="text-cyan-400"> Your Credit.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg text-slate-400">
          Track individual contributions, understand team progress,
          and make project evaluations more transparent.
        </p>

        <a
          href="#get-started"
          className="mt-8 px-7 py-3 rounded-lg bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 transition"
        >
          Get Started
        </a>
      </main>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-slate-900/50">
        <div className="max-w-6xl mx-auto">

          <div className="text-center mb-16">
            <p className="text-cyan-400 font-semibold tracking-widest uppercase text-sm">
              What We Offer
            </p>

            <h2 className="text-4xl font-bold text-white mt-4">
              Contributions Made Visible
            </h2>

            <p className="text-slate-400 mt-4 max-w-2xl mx-auto">
              Understand how every team member contributes to the
              progress of a project through transparent evidence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* Feature 1 */}
            <div className="p-8 rounded-2xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 transition">
              <div className="text-3xl mb-5">💻</div>

              <h3 className="text-xl font-bold text-white mb-3">
                GitHub Activity
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Track commits, pull requests and changed files
                to understand each member's coding activity.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-8 rounded-2xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 transition">
              <div className="text-3xl mb-5">📋</div>

              <h3 className="text-xl font-bold text-white mb-3">
                Task Tracking
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Monitor completed and unfinished tasks to
                understand individual responsibilities.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-8 rounded-2xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 transition">
              <div className="text-3xl mb-5">📊</div>

              <h3 className="text-xl font-bold text-white mb-3">
                Contribution Reports
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Generate clear reports using project evidence,
                timelines and contribution summaries.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="py-24 px-6 bg-slate-950"
      >
        <div className="max-w-6xl mx-auto">

          {/* Section Heading */}
          <div className="text-center mb-16">
            <p className="text-cyan-400 font-semibold tracking-widest uppercase text-sm">
              Simple Process
            </p>

            <h2 className="text-4xl font-bold text-white mt-4">
              How FairShare AI Works
            </h2>

            <p className="text-slate-400 mt-4 max-w-2xl mx-auto">
              From project activity to meaningful contribution insights,
              everything follows a simple process.
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

            {/* Step 1 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 text-2xl font-bold">
                01
              </div>

              <h3 className="text-xl font-bold text-white mt-6 mb-3">
                Connect GitHub
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Connect your project repository to collect
                relevant commits, pull requests and file activity.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 text-2xl font-bold">
                02
              </div>

              <h3 className="text-xl font-bold text-white mt-6 mb-3">
                Analyse Contributions
              </h3>

              <p className="text-slate-400 leading-relaxed">
                Organise project evidence by team member,
                activity type and project timeline.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 text-2xl font-bold">
                03
              </div>

              <h3 className="text-xl font-bold text-white mt-6 mb-3">
                Generate Reports
              </h3>

              <p className="text-slate-400 leading-relaxed">
                View contribution summaries and supporting
                evidence through clear, readable reports.
              </p>
            </div>

          </div>
        </div>
      </section>


      {/* Call To Action Section */}
      <section
        id="get-started"
        className="py-24 px-6 bg-slate-900/50"
      >
        <div className="max-w-4xl mx-auto text-center">

          <p className="text-cyan-400 font-semibold tracking-widest uppercase text-sm">
            Make Every Contribution Count
          </p>

          <h2 className="text-4xl md:text-5xl font-bold text-white mt-5">
            Ready to Make Teamwork
            <span className="text-cyan-400"> Fairer?</span>
          </h2>

          <p className="text-slate-400 text-lg mt-6 max-w-2xl mx-auto">
            Bring transparency to your team projects.
            Recognise individual efforts and make
            contribution tracking more meaningful.
          </p>

          <a
            href="#home"
            className="inline-block mt-9 px-8 py-4 rounded-xl bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 transition"
          >
            Explore FairShare AI
          </a>

        </div>
      </section>


      <Dashboard />
    </div>
  )
}

export default App
