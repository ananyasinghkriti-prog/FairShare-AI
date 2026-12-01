
import { useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

// Demo contribution data
const contributionData = [
  { name: 'Ananya', commits: 24 },
  { name: 'Amaan', commits: 18 },
]

// Demo team member data
const teamMembers = [
  {
    name: 'Ananya',
    role: 'Frontend Developer',
    commits: 24,
    tasks: 8,
    status: 'Active',
  },
  {
    name: 'Amaan',
    role: 'Backend Developer',
    commits: 18,
    tasks: 6,
    status: 'Active',
  },
]

// Demo recent activity
const recentActivities = [
  {
    member: 'Ananya',
    activity: 'Created the dashboard UI',
    type: 'Frontend',
    date: 'Today',
  },
  {
    member: 'Amaan',
    activity: 'Worked on backend API',
    type: 'Backend',
    date: 'Today',
  },
  {
    member: 'Ananya',
    activity: 'Added contribution charts',
    type: 'Frontend',
    date: 'Today',
  },
  {
    member: 'Amaan',
    activity: 'Worked on database integration',
    type: 'Backend',
    date: 'Today',
  },
]

// Demo contribution evidence
const contributionEvidence = [
  {
    member: 'Ananya',
    evidence: 'Dashboard UI development',
    source: 'Frontend',
    status: 'Completed',
  },
  {
    member: 'Ananya',
    evidence: 'Contribution chart implementation',
    source: 'Frontend',
    status: 'Completed',
  },
  {
    member: 'Amaan',
    evidence: 'Backend API development',
    source: 'Backend',
    status: 'In Progress',
  },
  {
    member: 'Amaan',
    evidence: 'Database integration',
    source: 'Database',
    status: 'In Progress',
  },
]

// Demo task tracking data
const tasks = [
  {
    title: 'Dashboard UI Development',
    assignedTo: 'Ananya',
    status: 'Completed',
  },
  {
    title: 'Contribution Chart Implementation',
    assignedTo: 'Ananya',
    status: 'Completed',
  },
  {
    title: 'Backend API Development',
    assignedTo: 'Amaan',
    status: 'In Progress',
  },
  {
    title: 'Database Integration',
    assignedTo: 'Amaan',
    status: 'Pending',
  },
]

// Demo documentation tracking data
const documentationRecords = [
  {
    member: 'Ananya',
    document: 'Project Overview Documentation',
    update: 'Project introduction and frontend details',
    date: 'Demo Record',
  },
  {
    member: 'Amaan',
    document: 'Backend Documentation',
    update: 'Backend API and database documentation',
    date: 'Demo Record',
  },
]

// Demo project timeline data
const projectTimeline = [
  {
    stage: 'Demo Stage 1',
    member: 'Ananya',
    activity: 'Dashboard UI development',
    type: 'Frontend',
  },
  {
    stage: 'Demo Stage 2',
    member: 'Ananya',
    activity: 'Contribution chart implementation',
    type: 'Frontend',
  },
  {
    stage: 'Demo Stage 2',
    member: 'Amaan',
    activity: 'Backend API development',
    type: 'Backend',
  },
  {
    stage: 'Demo Stage 3',
    member: 'Amaan',
    activity: 'Database integration',
    type: 'Backend',
  },
]

// Demo supporting evidence data
const supportingEvidence = [
  {
    member: 'Ananya',
    type: 'Task',
    description: 'Dashboard UI Development',
    reference: 'Demo reference — actual link pending',
  },
  {
    member: 'Ananya',
    type: 'Documentation',
    description: 'Project Overview Documentation',
    reference: 'Demo reference — actual link pending',
  },
  {
    member: 'Amaan',
    type: 'Task',
    description: 'Backend API Development',
    reference: 'Demo reference — actual link pending',
  },
  {
    member: 'Amaan',
    type: 'Repository',
    description: 'GitHub repository activity',
    reference: 'GitHub integration pending',
  },
]

// Demo contribution report data
const contributionReport = [
  {
    member: 'Ananya',
    role: 'Frontend Developer',
    tasksCompleted: 8,
    commits: 24,
    summary: 'Worked on dashboard UI and frontend components.',
  },
  {
    member: 'Amaan',
    role: 'Backend Developer',
    tasksCompleted: 6,
    commits: 18,
    summary: 'Worked on backend APIs and database integration.',
  },
]

// Demo AI contribution summaries
const contributionSummaries = [
  {
    member: 'Ananya',
    role: 'Frontend Developer',
    summary:
      'Worked on the user interface, dashboard layout, contribution charts and activity display.',
    strengths: 'Frontend development and UI implementation',
  },
  {
    member: 'Amaan',
    role: 'Backend Developer',
    summary:
      'Worked on backend API development and database integration for project functionality.',
    strengths: 'Backend development and database management',
  },
]

function Dashboard() {
  // GitHub repository validation states
  const [repoUrl, setRepoUrl] = useState('')
  const [message, setMessage] = useState('')
  const [isValid, setIsValid] = useState(false)

  // Validate GitHub repository URL
  function handleConnect() {
    const githubPattern =
      /^https:\/\/github\.com\/[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+\/?$/

    if (!githubPattern.test(repoUrl.trim())) {
      setIsValid(false)
      setMessage('Please enter a valid GitHub repository URL.')
      return
    }

    setIsValid(true)
    setMessage(
      'Valid repository URL! Backend integration is still pending.'
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-10">
        <div>
          <p className="text-cyan-400 text-sm font-semibold">
            FAIRSHARE AI / DASHBOARD
          </p>

          <h1 className="text-3xl font-bold mt-2">
            Project Overview
          </h1>

          <p className="text-slate-400 mt-2">
            Welcome to your contribution dashboard.
          </p>
        </div>

        <span className="px-4 py-2 rounded-lg bg-amber-400/10 text-amber-300 text-sm">
          Demo Data
        </span>
      </div>

      {/* Project Information */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mb-8">
        <p className="text-slate-400 text-sm">Current Project</p>

        <h2 className="text-2xl font-bold mt-2">
          FairShare AI
        </h2>

        <p className="text-slate-400 mt-2">
          Evidence-based team contribution tracking
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">

        <div className="bg-slate-900 border border-white/10 rounded-xl p-6">
          <p className="text-slate-400 text-sm">Team Members</p>
          <h2 className="text-3xl font-bold mt-3">2</h2>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-6">
          <p className="text-slate-400 text-sm">Total Commits</p>
          <h2 className="text-3xl font-bold mt-3 text-cyan-400">42</h2>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-6">
          <p className="text-slate-400 text-sm">Tasks Completed</p>
          <h2 className="text-3xl font-bold mt-3 text-green-400">14</h2>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-6">
          <p className="text-slate-400 text-sm">Project Status</p>
          <h2 className="text-2xl font-bold mt-3 text-cyan-400">
            In Progress
          </h2>
        </div>

      </div>

      {/* Contribution Chart */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mb-10">

        <h2 className="text-xl font-bold mb-2">
          Team Activity Overview
        </h2>

        <p className="text-slate-400 text-sm mb-6">
          Commit activity by team member (sample data)
        </p>

        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={contributionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />

              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />

              <Bar
                dataKey="commits"
                fill="#22d3ee"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Team Contribution Table */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mb-10">

        <h2 className="text-xl font-bold mb-6">
          Team Contributions
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-sm">
                <th className="py-4 pr-4">Member</th>
                <th className="py-4 pr-4">Role</th>
                <th className="py-4 pr-4">Commits</th>
                <th className="py-4 pr-4">Tasks</th>
                <th className="py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {teamMembers.map((member) => (
                <tr
                  key={member.name}
                  className="border-b border-white/5 text-sm"
                >
                  <td className="py-4 pr-4 font-semibold">
                    {member.name}
                  </td>

                  <td className="py-4 pr-4 text-slate-400">
                    {member.role}
                  </td>

                  <td className="py-4 pr-4 text-cyan-400">
                    {member.commits}
                  </td>

                  <td className="py-4 pr-4">
                    {member.tasks}
                  </td>

                  <td className="py-4">
                    <span className="text-green-400">
                      {member.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mb-10">

        <h2 className="text-xl font-bold mb-2">
          Recent Activity
        </h2>

        <p className="text-slate-400 text-sm mb-6">
          Latest updates from your team (sample data)
        </p>

        <div className="space-y-5">
          {recentActivities.map((item, index) => (
            <div
              key={index}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4"
            >
              <div>
                <p className="font-semibold text-white">
                  {item.member}
                </p>

                <p className="text-slate-400 text-sm mt-1">
                  {item.activity}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-cyan-400 text-xs bg-cyan-400/10 px-3 py-1 rounded-full">
                  {item.type}
                </span>

                <span className="text-slate-500 text-xs">
                  {item.date}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contribution Evidence */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6">

        <h2 className="text-xl font-bold mb-2">
          Contribution Evidence
        </h2>

        <p className="text-slate-400 text-sm mb-6">
          Supporting records of team contributions (sample data)
        </p>

        <div className="space-y-4">
          {contributionEvidence.map((item, index) => (
            <div
              key={index}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-800/60"
            >
              <div>
                <p className="font-semibold text-white">
                  {item.member}
                </p>

                <p className="text-slate-400 text-sm mt-1">
                  {item.evidence}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-cyan-400 text-xs">
                  {item.source}
                </span>

                <span
                  className={`text-xs px-3 py-1 rounded-full ${
                    item.status === 'Completed'
                      ? 'bg-green-400/10 text-green-400'
                      : 'bg-amber-400/10 text-amber-300'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
{/* Task Tracking */}
<div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

  <h2 className="text-xl font-bold mb-2">
    Task Tracking
  </h2>

  <p className="text-slate-400 text-sm mb-6">
    View completed and unfinished tasks assigned to team members.
  </p>

  <div className="space-y-4">
    {tasks.map((task, index) => (
      <div
        key={index}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-800/60"
      >
        <div>
          <p className="font-semibold text-white">
            {task.title}
          </p>

          <p className="text-slate-400 text-sm mt-1">
            Assigned to: {task.assignedTo}
          </p>
        </div>

        <span
          className={`text-xs px-3 py-2 rounded-full w-fit ${
            task.status === 'Completed'
              ? 'bg-green-400/10 text-green-400'
              : task.status === 'In Progress'
                ? 'bg-cyan-400/10 text-cyan-400'
                : 'bg-amber-400/10 text-amber-300'
          }`}
        >
          {task.status}
        </span>
      </div>
    ))}
  </div>

  <p className="text-slate-500 text-xs mt-5">
    Demonstration task records — actual task data will be connected through the backend.
  </p>

</div>


{/* Documentation Tracking */}
<div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

  <h2 className="text-xl font-bold mb-2">
    Documentation Tracking
  </h2>

  <p className="text-slate-400 text-sm mb-6">
    Track documentation contributions and recorded updates by team members.
  </p>

  <div className="space-y-4">
    {documentationRecords.map((item, index) => (
      <div
        key={index}
        className="p-4 rounded-xl bg-slate-800/60"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

          <div>
            <p className="font-semibold text-white">
              {item.document}
            </p>

            <p className="text-slate-400 text-sm mt-1">
              Contributor: {item.member}
            </p>
          </div>

          <span className="text-cyan-400 text-xs bg-cyan-400/10 px-3 py-2 rounded-full w-fit">
            {item.date}
          </span>

        </div>

        <p className="text-slate-300 text-sm mt-3">
          {item.update}
        </p>
      </div>
    ))}
  </div>

  <p className="text-slate-500 text-xs mt-5">
    Demonstration records — actual documentation updates will be collected through the backend.
  </p>

</div>

{/* Project Timeline */}
<div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

  <h2 className="text-xl font-bold mb-2">
    Project Timeline
  </h2>

  <p className="text-slate-400 text-sm mb-6">
    View project activities in the order they took place.
  </p>

  <div className="space-y-6">
    {projectTimeline.map((item, index) => (
      <div key={index} className="flex gap-4">

        <div className="flex flex-col items-center">
          <div className="w-3 h-3 rounded-full bg-cyan-400 mt-1"></div>

          {index !== projectTimeline.length - 1 && (
            <div className="w-px h-full bg-slate-700 mt-2"></div>
          )}
        </div>

        <div className="flex-1 pb-2">
          <p className="text-cyan-400 text-xs font-semibold">
            {item.stage}
          </p>

          <h3 className="text-white font-semibold mt-1">
            {item.activity}
          </h3>

          <p className="text-slate-400 text-sm mt-1">
            Contributor: {item.member}
          </p>

          <span className="inline-block mt-2 text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full">
            {item.type}
          </span>
        </div>

      </div>
    ))}
  </div>

  <p className="text-slate-500 text-xs mt-4">
    Demonstration timeline — actual project activity timestamps will come from the backend.
  </p>

</div>

{/* Supporting Evidence Links */}
<div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

  <h2 className="text-xl font-bold mb-2">
    Supporting Evidence
  </h2>

  <p className="text-slate-400 text-sm mb-6">
    View the references associated with each team member's contributions.
  </p>

  <div className="space-y-4">
    {supportingEvidence.map((item, index) => (
      <div
        key={index}
        className="p-4 rounded-xl bg-slate-800/60"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

          <div>
            <h3 className="text-white font-semibold">
              {item.description}
            </h3>

            <p className="text-slate-400 text-sm mt-1">
              Contributor: {item.member}
            </p>
          </div>

          <span className="text-cyan-400 text-xs bg-cyan-400/10 px-3 py-2 rounded-full w-fit">
            {item.type}
          </span>

        </div>

        <p className="text-slate-500 text-xs mt-3">
          {item.reference}
        </p>
      </div>
    ))}
  </div>

  <p className="text-slate-500 text-xs mt-5">
    Demo references — actual evidence links will be collected through backend integration.
  </p>

</div>

{/* Contribution Report */}
<div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

  <h2 className="text-xl font-bold mb-2">
    Contribution Report
  </h2>

  <p className="text-slate-400 text-sm mb-6">
    Overview of each team member's recorded project contributions.
  </p>

  <div className="space-y-5">
    {contributionReport.map((item, index) => (
      <div
        key={index}
        className="p-5 rounded-xl bg-slate-800/60"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

          <div>
            <h3 className="text-white font-semibold text-lg">
              {item.member}
            </h3>

            <p className="text-slate-400 text-sm">
              {item.role}
            </p>
          </div>

          <span className="text-cyan-400 text-xs bg-cyan-400/10 px-3 py-2 rounded-full w-fit">
            Demo Report
          </span>

        </div>

        <div className="grid grid-cols-2 gap-4 mt-5">

          <div className="bg-slate-900 rounded-xl p-4">
            <p className="text-slate-400 text-xs">
              Tasks Completed
            </p>
            <p className="text-white text-2xl font-bold mt-1">
              {item.tasksCompleted}
            </p>
          </div>

          <div className="bg-slate-900 rounded-xl p-4">
            <p className="text-slate-400 text-xs">
              Demo Commit Count
            </p>
            <p className="text-white text-2xl font-bold mt-1">
              {item.commits}
            </p>
          </div>

        </div>

        <p className="text-slate-300 text-sm mt-4">
          {item.summary}
        </p>

      </div>
    ))}
  </div>

  <p className="text-slate-500 text-xs mt-5">
    Demonstration report — verified contribution data and PDF export require backend integration.
  </p>

</div>

      {/* AI Contribution Summary */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold">
              AI Contribution Summary
            </h2>

            <p className="text-slate-400 text-sm mt-2">
              Understand each member's project activities.
            </p>
          </div>

          <span className="text-cyan-400 text-xs bg-cyan-400/10 px-3 py-2 rounded-lg">
            Demo Summary
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {contributionSummaries.map((item) => (
            <div
              key={item.member}
              className="bg-slate-800/60 border border-white/5 rounded-xl p-5"
            >
              <h3 className="text-lg font-bold text-white">
                {item.member}
              </h3>

              <p className="text-cyan-400 text-sm mt-1">
                {item.role}
              </p>

              <p className="text-slate-300 text-sm leading-relaxed mt-5">
                {item.summary}
              </p>

              <div className="mt-5 pt-4 border-t border-white/10">
                <p className="text-slate-500 text-xs uppercase tracking-wider">
                  Area of contribution
                </p>

                <p className="text-white text-sm mt-2">
                  {item.strengths}
                </p>
              </div>
            </div>
          ))}

        </div>

        <p className="text-slate-500 text-xs mt-5">
          Illustrative summaries only. Final summaries will be based on
          collected project evidence and reviewed by the team.
        </p>

      </div>

      {/* GitHub Repository Connection */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 mt-10">

        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold">
              GitHub Repository
            </h2>

            <p className="text-slate-400 text-sm mt-2">
              Connect your project repository to analyse team activity.
            </p>
          </div>

          <span className="text-amber-300 text-xs bg-amber-400/10 px-3 py-2 rounded-lg">
            Integration Pending
          </span>
        </div>

        <label className="block text-sm text-slate-300 mb-2">
          Repository URL
        </label>

        <input
          type="url"
          value={repoUrl}
          onChange={(e) => {
            setRepoUrl(e.target.value)
            setMessage('')
            setIsValid(false)
          }}
          placeholder="https://github.com/username/repository"
          className="w-full bg-slate-800 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
        />

        <button
          type="button"
          onClick={handleConnect}
          className="mt-5 px-6 py-3 rounded-lg bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300"
        >
          Validate Repository
        </button>

        {message && (
          <p
            className={`text-sm mt-4 ${
              isValid ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {message}
          </p>
        )}

        <p className="text-slate-500 text-xs mt-4">
          URL validation is available. Actual GitHub integration requires
          backend API connection.
        </p>

      </div>

      {/* Demo Notice */}
      <p className="text-center text-slate-500 text-xs mt-8">
        Demonstration dashboard — all displayed activity and numbers
        are sample data, not live project records.
      </p>

    </div>
  )
}

export default Dashboard
