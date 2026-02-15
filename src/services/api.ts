import { useAuthStore } from '../store/authStore';

// Update this URL to your local backend host.
const BASE_URL = 'http://192.168.0.103:8000/api';

const getHeaders = () => {
  const token = useAuthStore.getState().token;
  return {
    'Content-Type': 'application/json',
    Authorization: token ? `Token ${token}` : '',
  };
};

export const api = {
  // Auth
  register: async (data: any) => {
    try {
      const response = await fetch(`${BASE_URL}/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch {
      return { error: 'Network error' };
    }
  },

  login: async (data: any) => {
    try {
      const response = await fetch(`${BASE_URL}/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch {
      return { error: 'Network error' };
    }
  },

  getProfile: async () => {
    try {
      const response = await fetch(`${BASE_URL}/me/`, { headers: getHeaders() });
      return await response.json();
    } catch {
      return null;
    }
  },

  updateProfile: async (data: any) => {
    try {
      const response = await fetch(`${BASE_URL}/me/`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  // Subjects
  getSubjects: async () => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/`, { headers: getHeaders() });
      if (!response.ok) return [];
      return await response.json();
    } catch {
      return [];
    }
  },

  createSubject: async (name: string, icon: string, goalSeconds: number = 0) => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          name,
          icon_name: icon,
          color_hex: '#38BDF8',
          daily_goal_seconds: goalSeconds,
        }),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  updateSubject: async (id: number, data: any) => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/${id}/`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  deleteSubject: async (id: number) => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/${id}/`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return response.ok;
    } catch {
      return false;
    }
  },

  // Tasks
  getSubjectTasks: async (subjectId: number) => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/${subjectId}/tasks/`, { headers: getHeaders() });
      if (!response.ok) return [];
      return await response.json();
    } catch {
      return [];
    }
  },

  createTask: async (subjectId: number, title: string) => {
    try {
      const response = await fetch(`${BASE_URL}/subjects/${subjectId}/tasks/`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ title }),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  updateTask: async (taskId: number, data: any) => {
    try {
      const response = await fetch(`${BASE_URL}/tasks/${taskId}/`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  deleteTask: async (taskId: number) => {
    try {
      const response = await fetch(`${BASE_URL}/tasks/${taskId}/`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return response.ok;
    } catch {
      return false;
    }
  },

  toggleTask: async (taskId: number) => {
    try {
      const response = await fetch(`${BASE_URL}/tasks/${taskId}/toggle/`, {
        method: 'POST',
        headers: getHeaders(),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  // Sessions and stats
  saveSession: async (subjectId: number, seconds: number) => {
    try {
      const response = await fetch(`${BASE_URL}/sessions/`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          subject: subjectId,
          duration_seconds: seconds,
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  },

  getStats: async () => {
    try {
      const response = await fetch(`${BASE_URL}/stats/`, { headers: getHeaders() });
      return await response.json();
    } catch {
      return null;
    }
  },

  // Groups
  getMyGroups: async () => {
    try {
      const response = await fetch(`${BASE_URL}/groups/`, { headers: getHeaders() });
      return await response.json();
    } catch {
      return [];
    }
  },

  getGroupDetails: async (id: number) => {
    try {
      const response = await fetch(`${BASE_URL}/groups/${id}/`, { headers: getHeaders() });
      return await response.json();
    } catch {
      return null;
    }
  },

  createGroup: async (name: string) => {
    try {
      const response = await fetch(`${BASE_URL}/groups/`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name }),
      });
      return await response.json();
    } catch {
      return null;
    }
  },

  joinGroup: async (code: string) => {
    try {
      const response = await fetch(`${BASE_URL}/groups/join/`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ invite_code: code }),
      });
      return await response.json();
    } catch {
      return { error: 'Network error' };
    }
  },

  leaveGroup: async (groupId: number) => {
    try {
      const response = await fetch(`${BASE_URL}/groups/${groupId}/leave/`, {
        method: 'POST',
        headers: getHeaders(),
      });
      return await response.json();
    } catch {
      return { error: 'Network error' };
    }
  },

  getLeaderboard: async (period: string, mode: 'users' | 'groups', filterMyGroups: boolean) => {
    try {
      const query = `period=${period}&mode=${mode}&filter_my_groups=${filterMyGroups}`;
      const response = await fetch(`${BASE_URL}/leaderboard/?${query}`, { headers: getHeaders() });
      return await response.json();
    } catch {
      return [];
    }
  },
};
