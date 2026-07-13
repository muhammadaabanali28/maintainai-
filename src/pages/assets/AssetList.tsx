import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Asset } from '../../types/asset';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, Plus, Search, Eye, Edit, Trash2 } from 'lucide-react';
import { mapAssetFromDb, mapAssetsFromDb } from '../../lib/db-map';

export default function AssetList() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Pagination
  const [page, setPage] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    fetchAssets();
  }, [page, search]);

  async function fetchAssets() {
    try {
      setLoading(true);
      
      let query = supabase
        .from('assets')
        .select('*')
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (search) {
        query = query.or(`name.ilike.%${search}%,asset_code.ilike.%${search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setAssets(mapAssetsFromDb(data));
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load assets: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    
    try {
      const { error } = await supabase.from('assets').delete().eq('id', id);
      if (error) throw error;
      toast.success('Asset deleted successfully');
      fetchAssets();
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to delete asset');
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Asset Management</h1>
          <p className="text-muted-foreground mt-1">Manage and track your company assets</p>
        </div>
        <div className="flex gap-4">
          <Link to="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
          <Link to="/assets/new">
            <Button><Plus className="w-4 h-4 mr-2" /> New Asset</Button>
          </Link>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm">
        <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
          <div className="relative w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or code..." 
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0); // reset pagination on search
              }}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Asset Name</th>
                <th className="px-6 py-4 font-medium">Code</th>
                <th className="px-6 py-4 font-medium">Category</th>
                <th className="px-6 py-4 font-medium">Condition</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && assets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    No assets found.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="border-b border-border hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground">{asset.asset_name}</td>
                    <td className="px-6 py-4 text-muted-foreground">{asset.asset_code}</td>
                    <td className="px-6 py-4">{asset.category}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary`}>
                        {asset.condition}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border border-border`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link to={`/assets/${asset.asset_code}`}>
                          <Button variant="ghost" size="icon" title="View Public Page">
                            <Eye className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        </Link>
                        <Link to={`/assets/${asset.id}/edit`}>
                          <Button variant="ghost" size="icon" title="Edit Asset">
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => asset.id && handleDelete(asset.id)}
                          title="Delete Asset"
                          className="hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <div className="p-4 border-t border-border flex justify-between items-center bg-muted/20">
          <p className="text-sm text-muted-foreground">
            Showing page {page + 1}
          </p>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0 || loading}
            >
              Previous
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(p => p + 1)}
              disabled={assets.length < pageSize || loading}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
