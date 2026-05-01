import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'
import {
  FolderKanban, CheckSquare, AlertTriangle, TrendingUp,
  Clock, ArrowRight, Activity, Users
} from 'lucide-react'

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <div style={{ width: 44, height: 44, borderRadius: 10, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: -1, lineHeight: 1 }}>{value ?? 0}</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>{label}</div>
        {sub && <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}

function TaskRow({ task }) {
  return (
    <Link
      to={`/projects/${task.project_id}/tasks/${task.id}`}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{task.project_name}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
        {task.due_date && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
            <Clock size={11} />
            {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}
      </div>
    </Link>
  )
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.get().then(r => r.data),
    retry: 1,
  })

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
      <div className="spinner" style={{ width: 36, height: 36 }} />
    </div>
  )

  if (error) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 400, gap: 16 }}>
      <AlertTriangle size={48} color="var(--danger)" />
      <h2 style={{ color: 'var(--danger)' }}>Failed to load dashboard</h2>
      <p style={{ color: 'var(--text-muted)' }}>Make sure the backend server is running on port 5000</p>
      <button className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button>
    </div>
  )

  const overview = data?.overview || {}
  const myTasks = data?.myTasks || []
  const overdueTasks = data?.overdueTasks || []
  const recentActivity = data?.recentActivity || []
  const upcomingDeadlines = data?.upcomingDeadlines || []
  const teamStats = data?.teamStats || []

  const completionPercent = overview.total_tasks > 0
    ? Math.round((overview.completed_tasks / overview.total_tasks) * 100)
    : 0

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>
          Good {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <StatCard icon={FolderKanban} label="Active Projects" value={overview.active_projects} color="var(--accent)" sub={`${overview.total_projects || 0} total`} />
        <StatCard icon={CheckSquare} label="Tasks Done" value={overview.completed_tasks} color="var(--success)" sub={`${completionPercent}% completion rate`} />
        <StatCard icon={TrendingUp} label="In Progress" value={overview.in_progress_tasks} color="var(--info)" sub="actively worked on" />
        <StatCard icon={AlertTriangle} label="Overdue Tasks" value={overview.overdue_tasks} color="var(--danger)" sub="need attention" />
      </div>

      {/* My Tasks + Upcoming */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* My Tasks */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>My Tasks</h2>
            <Link to="/projects" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {myTasks.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <CheckSquare size={32} />
              <p>No tasks assigned to you</p>
            </div>
          ) : (
            myTasks.slice(0, 6).map(task => <TaskRow key={task.id} task={task} />)
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            Upcoming Deadlines
          </h2>
          {upcomingDeadlines.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <Clock size={28} />
              <p>No deadlines in next 7 days</p>
            </div>
          ) : (
            upcomingDeadlines.map(task => (
              <Link
                key={task.id}
                to={`/projects/${task.project_id}/tasks/${task.id}`}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{task.project_name}</div>
                </div>
                <span style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 600 }}>
                  {format(new Date(task.due_date), 'MMM d')}
                </span>
              </Link>
            ))
          )}
        </div>

        {/* Overdue Tasks */}
        {overdueTasks.length > 0 && (
          <div className="card" style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <AlertTriangle size={16} color="var(--danger)" />
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)' }}>
                Overdue ({overdueTasks.length})
              </h2>
            </div>
            {overdueTasks.slice(0, 5).map(task => <TaskRow key={task.id} task={task} />)}
          </div>
        )}

        {/* Team Stats - Admin Only */}
        {isAdmin && teamStats.length > 0 && (
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={16} color="var(--accent)" />
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>Team Overview</h2>
              </div>
              <Link to="/team" className="btn btn-ghost btn-sm">
                Manage <ArrowRight size={12} />
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {teamStats.slice(0, 5).map(member => (
                <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--bg-elevated)', borderRadius: 8 }}>
                  <img src={member.avatar} alt={member.name} className="avatar avatar-sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{member.assigned_tasks} tasks · {member.completed_tasks} done</div>
                  </div>
                  <span className={`badge badge-${member.role}`}>{member.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Activity size={16} color="var(--accent)" />
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Recent Activity</h2>
        </div>
        {recentActivity.length === 0 ? (
          <div className="empty-state" style={{ padding: 16 }}>
            <p>No recent activity yet</p>
          </div>
        ) : (
          recentActivity.map(a => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <img src={a.user_avatar} alt={a.user_name} className="avatar avatar-sm" style={{ marginTop: 1 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{a.user_name} </span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                  {a.action.replace(/_/g, ' ')}
                </span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                {format(new Date(a.created_at), 'MMM d, h:mm a')}
              </span>
            </div>
          ))
        )}
      </div>

    </div>
  )
}