import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Asset } from '../../types/asset';
import { Button } from '../../components/ui/Button';
import { Calendar, MapPin, Tag, Activity, AlertTriangle } from 'lucide-react';
import { mapAssetFromDb } from '../../lib/db-map';
import { motion } from 'framer-motion';

export default function PublicAssetPage() {
  const { assetCode } = useParams();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPublicAsset() {
      try {
        const { data, error } = await supabase
          .from('assets')
          .select('*')
          .eq('asset_code', assetCode)
          .single();

        if (error || !data) {
          setError('Asset not found or no longer exists.');
        } else {
          setAsset(mapAssetFromDb(data));
        }
      } catch (err) {
        setError('Error loading asset data.');
      } finally {
        setLoading(false);
      }
    }
    fetchPublicAsset();
  }, [assetCode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/10">
        <div className="animate-pulse text-muted-foreground">Loading asset information...</div>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/10 p-4">
        <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2 text-foreground">Asset Not Found</h1>
        <p className="text-muted-foreground mb-6 text-center max-w-md">
          The asset you are looking for does not exist or has been removed from the system.
        </p>
        <Link to="/login">
          <Button variant="outline">Go to Employee Portal</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/10 p-4 sm:p-8 flex justify-center items-start">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-xl overflow-hidden mt-8"
      >
        {/* Header */}
        <div className="bg-primary p-8 text-primary-foreground text-center">
          <div className="inline-block bg-primary-foreground/20 rounded-full px-3 py-1 text-xs font-semibold tracking-wider uppercase mb-4">
            Public Asset Record
          </div>
          <h1 className="text-3xl font-bold mb-2">{asset.asset_name}</h1>
          <p className="text-primary-foreground/80 font-mono text-lg">{asset.asset_code}</p>
        </div>

        {/* Content */}
        <div className="p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            
            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <Tag className="w-4 h-4"/> Category
                </p>
                <p className="text-lg font-semibold text-foreground">{asset.category}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4"/> Location
                </p>
                <p className="text-lg font-semibold text-foreground">{asset.location}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4"/> Condition
                </p>
                <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium bg-secondary text-secondary-foreground">
                  {asset.condition}
                </span>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4"/> Status
                </p>
                <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium border border-border">
                  {asset.status}
                </span>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4"/> Last Service
                </p>
                <p className="text-lg font-semibold text-foreground">{asset.last_service || 'No Record'}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4"/> Next Service
                </p>
                <p className="text-lg font-semibold text-primary">{asset.next_service || 'Not Scheduled'}</p>
              </div>
            </div>

          </div>

          <div className="mt-12 pt-6 border-t border-border flex flex-col items-center text-center">
            <p className="text-sm text-muted-foreground mb-4">
              This is a verified record from the MaintainIQ system. Internal notes, costs, and technician details are kept private.
            </p>
            <Link to="/login">
              <Button variant="ghost" className="text-muted-foreground">Employee Login</Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
