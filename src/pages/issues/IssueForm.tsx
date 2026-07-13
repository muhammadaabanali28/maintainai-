import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '../../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, ArrowLeft, Send, Upload } from 'lucide-react';
import { issueSchema, Issue } from '../../types/issue';
import { Asset } from '../../types/asset';
import { analyzeIssue, AIAnalysisResult } from '../../lib/gemini';
import { mapAssetsFromDb, mapIssueToDb } from '../../lib/db-map';
import { logHistory } from '../../lib/history';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function IssueForm() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<Partial<Asset>[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AIAnalysisResult | null>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<Issue>({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      priority: 'Medium',
      category: 'General',
      status: 'Reported'
    }
  });

  useEffect(() => {
    async function fetchAssets() {
      try {
        const { data, error } = await supabase
          .from('assets')
          .select('id, name, asset_code, category, location, condition')
          .order('name');
        
        if (error) throw error;
        setAssets(mapAssetsFromDb(data));
      } catch (err) {
        toast.error('Failed to load assets');
      } finally {
        setLoadingAssets(false);
      }
    }
    fetchAssets();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyzeWithAI = async () => {
    const description = watch('description');
    const assetId = watch('asset_id');
    
    if (!description || description.length < 10) {
      toast.error('Please write a longer description (at least 10 characters) before analyzing.');
      return;
    }

    if (!assetId) {
      toast.error('Please select an asset first.');
      return;
    }

    const selectedAsset = assets.find(a => a.id === assetId);
    if (!selectedAsset) return;

    try {
      setAnalyzing(true);
      const result = await analyzeIssue(
        selectedAsset.asset_name || 'Unknown Asset',
        selectedAsset.category || 'Unknown Category',
        selectedAsset.location || 'Unknown Location',
        selectedAsset.condition || 'Unknown Condition',
        description
      );
      setAiSuggestion(result);
      toast.success('AI Analysis Complete!');
    } catch (err: any) {
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const applyAISuggestions = () => {
    if (!aiSuggestion) return;
    setValue('title', aiSuggestion.title);
    setValue('category', aiSuggestion.category);
    setValue('priority', aiSuggestion.priority);
    
    // Format the description beautifully to preserve schema
    const currentDesc = watch('description');
    const enrichedDescription = `
${currentDesc}

---
**AI DIAGNOSTICS**
- **Possible Causes**: ${aiSuggestion.possible_causes.join(', ')}
- **Recommended Checks**: ${aiSuggestion.diagnostic_checks.join(', ')}
- **⚠️ SAFETY WARNING**: ${aiSuggestion.safety_warning}
    `.trim();

    setValue('description', enrichedDescription);
    setAiSuggestion(null); // hide preview after applying
    toast.success('Suggestions applied successfully');
  };

  const onSubmit = async (data: Issue) => {
    try {
      setUploading(true);
      let evidenceUrl = '';

      // 1. Upload image if provided
      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `evidence/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('issue-evidence')
          .upload(filePath, file);

        if (uploadError) {
          throw new Error('Failed to upload image. Make sure the "issue-evidence" bucket exists and is public.');
        }

        const { data: publicUrlData } = supabase.storage
          .from('issue-evidence')
          .getPublicUrl(filePath);
          
        evidenceUrl = publicUrlData.publicUrl;
      }

      // 2. Generate Issue Number
      const issueNumber = `ISS-${Math.floor(Date.now() / 1000)}`;
      
      // 3. Insert Issue
      const issueData = mapIssueToDb({
        ...data,
        issue_number: issueNumber,
        evidence_image: evidenceUrl || undefined,
      });

      const { error: insertError } = await supabase.from('issues').insert([issueData]);
      if (insertError) throw insertError;

      // Log to asset history
      await logHistory(
        data.asset_id,
        'Issue Reported',
        `Issue "${issueNumber}" reported by ${data.reporter_name}: ${data.title}. Priority: ${data.priority}.`
      );

      // 4. Update Asset Status
      const { error: updateError } = await supabase
        .from('assets')
        .update({ status: 'Issue Reported' })
        .eq('id', data.asset_id);
        
      if (updateError) {
        console.error('Failed to update asset status:', updateError);
        toast.error('Issue created, but failed to update asset status.');
      } else {
        toast.success('Issue reported successfully!');
      }

      navigate('/dashboard');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to report issue');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link to="/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Report an Issue</h1>
          <p className="text-muted-foreground mt-1">Submit a new maintenance or repair request.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-card border border-border p-6 rounded-xl shadow-sm">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1 md:col-span-2 space-y-2">
            <label className="text-sm font-medium">Issue Title <span className="text-destructive">*</span></label>
            <Input {...register('title')} placeholder="Brief summary of the problem" className={errors.title ? 'border-destructive' : ''} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Select Asset <span className="text-destructive">*</span></label>
            <select 
              {...register('asset_id')} 
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${errors.asset_id ? 'border-destructive' : ''}`}
              disabled={loadingAssets}
            >
              <option value="">{loadingAssets ? 'Loading assets...' : 'Select an asset'}</option>
              {assets.map(a => (
                <option key={a.id} value={a.id}>{a.asset_name} ({a.asset_code})</option>
              ))}
            </select>
            {errors.asset_id && <p className="text-xs text-destructive">{errors.asset_id.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Category <span className="text-destructive">*</span></label>
            <select {...register('category')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="General">General</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Electrical">Electrical</option>
              <option value="Software">Software</option>
              <option value="Safety">Safety</option>
            </select>
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Priority <span className="text-destructive">*</span></label>
            <select {...register('priority')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
            {errors.priority && <p className="text-xs text-destructive">{errors.priority.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Evidence Image (Optional)</label>
            <div className="flex items-center gap-4">
              <Button type="button" variant="outline" className="relative cursor-pointer">
                <Upload className="w-4 h-4 mr-2" />
                {file ? 'Change Image' : 'Upload Image'}
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </Button>
              {file && <span className="text-sm text-muted-foreground truncate w-48">{file.name}</span>}
            </div>
          </div>
          
          <div className="col-span-1 md:col-span-2 space-y-2">
            <div className="flex justify-between items-end mb-1">
              <label className="text-sm font-medium">Description / Complaint <span className="text-destructive">*</span></label>
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={handleAnalyzeWithAI}
                disabled={analyzing}
                className="text-indigo-600 border-indigo-200 hover:bg-indigo-50"
              >
                {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Analyze with AI
              </Button>
            </div>
            <textarea 
              {...register('description')} 
              rows={4}
              className={`flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${errors.description ? 'border-destructive' : ''}`}
              placeholder="Detailed description of the issue..."
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          {aiSuggestion && (
            <div className="col-span-1 md:col-span-2 bg-indigo-50 border border-indigo-100 rounded-xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  AI Diagnostics Preview
                </h3>
                <Button type="button" onClick={applyAISuggestions} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Apply Suggestions
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-semibold text-indigo-900">Suggested Title</p>
                  <p className="text-indigo-700">{aiSuggestion.title}</p>
                </div>
                <div>
                  <p className="font-semibold text-indigo-900">Classification</p>
                  <p className="text-indigo-700">Priority: {aiSuggestion.priority} | Category: {aiSuggestion.category}</p>
                </div>
                <div className="col-span-2">
                  <p className="font-semibold text-indigo-900">Possible Causes</p>
                  <ul className="list-disc list-inside text-indigo-700">
                    {aiSuggestion.possible_causes.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
                <div className="col-span-2">
                  <p className="font-semibold text-indigo-900">Initial Diagnostics</p>
                  <ul className="list-disc list-inside text-indigo-700">
                    {aiSuggestion.diagnostic_checks.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
                <div className="col-span-2 bg-white/60 p-3 rounded-lg border border-red-200">
                  <p className="font-semibold text-red-700">⚠️ Safety Warning</p>
                  <p className="text-red-600">{aiSuggestion.safety_warning}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Reporter Name <span className="text-destructive">*</span></label>
            <Input {...register('reporter_name')} placeholder="John Doe" className={errors.reporter_name ? 'border-destructive' : ''} />
            {errors.reporter_name && <p className="text-xs text-destructive">{errors.reporter_name.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Reporter Phone/Contact</label>
            <Input {...register('phone')} placeholder="+1 (555) 000-0000" />
          </div>

        </div>

        <div className="flex justify-end gap-4 pt-4 border-t border-border">
          <Link to="/dashboard">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isSubmitting || uploading}>
            {(isSubmitting || uploading) ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
            Submit Report
          </Button>
        </div>
      </form>
    </div>
  );
}
