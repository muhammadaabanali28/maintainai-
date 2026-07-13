import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Asset } from '../../types/asset';
import { Button } from '../../components/ui/Button';
import { QRCodeGenerator } from '../../components/ui/QRCodeGenerator';
import AssetHistory from '../../components/ui/AssetHistory';
import { ArrowLeft, Edit, Calendar, MapPin, Tag, Activity } from 'lucide-react';
import { mapAssetFromDb } from '../../lib/db-map';

export default function AssetDetails() {
  const { id } = useParams();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAsset() {
      try {
        const { data, error } = await supabase.from('assets').select('*').eq('id', id).single();
        if (error) throw error;
        setAsset(mapAssetFromDb(data));
      } catch (err) {
        toast.error('Failed to load asset details');
      } finally {
        setLoading(false);
      }
    }
    fetchAsset();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading asset details...</div>;
  }

  if (!asset) {
    return <div className="p-8 text-center text-destructive">Asset not found.</div>;
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <Link to="/assets">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{asset.asset_name}</h1>
            <p className="text-muted-foreground mt-1">Code: {asset.asset_code}</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Link to={`/assets/${asset.id}/edit`}>
            <Button><Edit className="w-4 h-4 mr-2" /> Edit Asset</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold border-b border-border pb-4 mb-4">Asset Information</h3>
            <div className="grid grid-cols-2 gap-y-6">
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Tag className="w-4 h-4"/> Category</p>
                <p className="font-medium mt-1">{asset.category}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><MapPin className="w-4 h-4"/> Location</p>
                <p className="font-medium mt-1">{asset.location}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Activity className="w-4 h-4"/> Condition</p>
                <p className="font-medium mt-1">{asset.condition}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Activity className="w-4 h-4"/> Status</p>
                <p className="font-medium mt-1">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium border border-border bg-muted/20">
                    {asset.status}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold border-b border-border pb-4 mb-4">Internal Notes</h3>
            <p className="text-sm whitespace-pre-wrap">{asset.notes || 'No notes available.'}</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold border-b border-border pb-4 mb-4">Lifecycle Dates</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4"/> Last Service</p>
                <p className="font-medium mt-1">{asset.last_service || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4"/> Next Service</p>
                <p className="font-medium mt-1 text-primary">{asset.next_service || 'N/A'}</p>
              </div>
            </div>
          </div>
          
          <QRCodeGenerator 
            assetCode={asset.asset_code} 
            assetName={asset.asset_name} 
            location={asset.location} 
          />
        </div>
      </div>

      {/* Asset History Timeline */}
      <div className="mt-6">
        <AssetHistory assetId={asset.id!} />
      </div>
    </div>
  );
}
