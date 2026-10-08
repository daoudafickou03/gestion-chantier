// Couche d'accès aux statistiques du tableau de bord (0010_dashboard.sql).
import { supabase } from '../lib/supabase';
import type { DashboardStats } from '../lib/types';

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('get_dashboard_stats');
  if (error) throw new Error(error.message);
  return data as DashboardStats;
}