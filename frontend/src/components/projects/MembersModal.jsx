import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { projectsApi, authApi } from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { X, UserPlus, Trash2, Crown, Shield, User } from 'lucide-react'
import toast from 'react-hot-toast'

export default function MembersModal({ project, onClose }) {
  const { user, isAdmin } = useAuth()
  const qc = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRole, setSelectedRole] = useState('member')

  const { data: allUsers } = useQuery({
    queryKey: ['users'],
    queryFn: () => authApi.getUsers().then(r => r.data.users),
  })

  const members = project.members || []
  const memberIds = members.map(m => m.id)
  const availableUsers = (allUsers || []).filter(u => !memberIds.includes(u.id))

  const addMutation = useMutation({
    mutationFn: () => projectsApi.addMember(project.id, { userId: selectedUserId, role: selectedRole }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      toast.success('Member added!')
      setSelectedUserId('')
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to add member'),
  })

  const removeMutation = useMutation({
    mutationFn: (userId) => projectsApi.removeMember(project.id, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      toast.success('Member removed')
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to remove member'),
  })

  const myRole = members.find(m => m.id === user.id)?.role
  const canManage = isAdmin || ['owner', 'admin'].includes(myRole)

  const getRoleIcon = (role) => {
    if (role === 'owner') return <Crown size={12} color="#f59e0b" />
    if (role === 'admin') return <Shield size={12} color="#6366f1" />
    return <User size={12} color="#64748b" />
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>
            Team Members ({members.length})
          </h2>
          <button className="btn btn-icon btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Add Member Section */}
          {canManage && availableUsers.length > 0 && (
            <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Add Member
              </p>
              <select
                className="select"
                value={selectedUserId}
                onChange={e => setSelectedUserId(e.target.value)}
              >
                <option value="">-- Select a user --</option>
                {availableUsers.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
              <select
                className="select"
                value={selectedRole}
                onChange={e => setSelectedRole(e.target.value)}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button
                className="btn btn-primary"
                onClick={() => addMutation.mutate()}
                disabled={!selectedUserId || addMutation.isPending}
                style={{ justifyContent: 'center' }}
              >
                <UserPlus size={15} />
                {addMutation.isPending ? 'Adding...' : 'Add to Project'}
              </button>
            </div>
          )}

          {/* Current Members List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Current Members
            </p>
            {members.map(member => (
              <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
                <img src={member.avatar} alt={member.name} className="avatar avatar-md" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    {member.name} {member.id === user.id && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>(you)</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{member.email}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {getRoleIcon(member.role)}
                  <span style={{ fontSize: 12, fontWeight: 600, color: member.role === 'owner' ? '#f59e0b' : 'var(--text-secondary)', textTransform: 'capitalize' }}>
                    {member.role}
                  </span>
                </div>
                {canManage && member.role !== 'owner' && member.id !== user.id && (
                  <button
                    className="btn btn-icon btn-ghost btn-sm"
                    onClick={() => removeMutation.mutate(member.id)}
                    style={{ color: 'var(--danger)' }}
                    title="Remove member"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}