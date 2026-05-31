import React from 'react';
import { X, Upload, Plus, Trash, Loader2, Package, LayoutGrid } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES = ["Mattresses", "Sofas", "Bed Back Cushion", "Furniture", "Curtains"];

const SUB_CATEGORIES: Record<string, string[]> = {
  "Mattresses": ["Memory Foam", "Latex", "Pocket Spring", "Dual Comfort", "Plus Series", "Essentials"],
  "Sofas": ["Bhartiya Baithak", "1-7 seated sofa", "Maharaja sofa", "Feature sofa", "Modern sofa set", "L type sofa", "Simple sofa set", "Sofa cum bed", "Sofa with tea table", "Sofa with lounger", "Sofa with storage box"],
  "Bed Back Cushion": ["Classic Support", "Orthopedic Wedge", "Premium Velvet", "Reading Pillows"],
  "Furniture": ["Premium Dining", "Elegant Living", "Modern Storage"],
  "Curtains": ["Curtains"]
};

const convertDriveLink = (url: string) => {
  if (!url) return "";
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? `https://lh3.googleusercontent.com/d/${match[1]}` : url;
};

export const AdminPanel: React.FC<AdminPanelProps> = ({ isOpen, onClose }) => {
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'add' | 'manage'>('add');
  const [products, setProducts] = React.useState<any[]>([]);
  const [formData, setFormData] = React.useState({
    title: '',
    img: '',
    category: 'Sofas',
    subCategory: 'Bhartiya Baithak',
    type: 'Premium',
    badge: '',
    features: ['']
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const productData = {
        ...formData,
        img: convertDriveLink(formData.img),
        features: formData.features.filter(f => f.trim() !== ""),
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, "products"), productData);
      alert("Product added successfully!");
      setFormData({
        title: '',
        img: '',
        category: 'Sofas',
        subCategory: 'Bhartiya Baithak',
        type: 'Premium',
        badge: '',
        features: ['']
      });
      setActiveTab('manage');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "products");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    
    try {
      await deleteDoc(doc(db, "products", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
    }
  };

  React.useEffect(() => {
    if (!isOpen) return;
    
    const q = query(collection(db, "products"), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProducts(prods);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "products");
    });

    return () => unsubscribe();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-gray-100 flex flex-col gap-4 bg-white">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2">
              <Package className="text-brand" /> Product Management
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-900">
              <X size={24} />
            </button>
          </div>

          <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
             <button 
               onClick={() => setActiveTab('add')}
               className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'add' ? 'bg-white text-brand shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Plus size={14} /> Add Product
             </button>
             <button 
               onClick={() => setActiveTab('manage')}
               className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'manage' ? 'bg-white text-brand shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <LayoutGrid size={14} /> Manage Existing ({products.length})
             </button>
          </div>
        </div>

        {activeTab === 'add' ? (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Product Title</label>
              <input 
                required
                type="text" 
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                placeholder="e.g. Royal Maharaja Sofa"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Google Drive Image Link</label>
              <div className="flex gap-2">
                <input 
                  required
                  type="url" 
                  value={formData.img}
                  onChange={e => setFormData({...formData, img: e.target.value})}
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                  placeholder="https://drive.google.com/file/d/..."
                />
              </div>
              <p className="text-[9px] font-bold text-gray-400 mt-2 uppercase tracking-tighter italic">* Direct link will be auto-generated</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Category</label>
                <select 
                  value={formData.category}
                  onChange={e => {
                    const cat = e.target.value;
                    setFormData({...formData, category: cat, subCategory: SUB_CATEGORIES[cat][0]});
                  }}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                >
                  {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Sub-Category</label>
                <select 
                  value={formData.subCategory}
                  onChange={e => setFormData({...formData, subCategory: e.target.value})}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                >
                  {SUB_CATEGORIES[formData.category].map(sub => <option key={sub} value={sub}>{sub}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
               <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Type</label>
                <input 
                  type="text" 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Badge (Optional)</label>
              <input 
                type="text" 
                value={formData.badge}
                onChange={e => setFormData({...formData, badge: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-sm font-bold"
                placeholder="e.g. EXCLUSIVE, BEST SELLER"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Features</label>
              {formData.features.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <input 
                    type="text" 
                    value={feature}
                    onChange={e => {
                      const newFeatures = [...formData.features];
                      newFeatures[index] = e.target.value;
                      setFormData({...formData, features: newFeatures});
                    }}
                    className="flex-1 px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all text-xs font-bold"
                    placeholder="e.g. Premium Material"
                  />
                  <button 
                    type="button"
                    onClick={() => {
                      const newFeatures = formData.features.filter((_, i) => i !== index);
                      setFormData({...formData, features: newFeatures});
                    }}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ))}
              <button 
                type="button"
                onClick={() => setFormData({...formData, features: [...formData.features, '']})}
                className="text-[10px] font-black text-brand uppercase tracking-widest flex items-center gap-1 hover:underline"
              >
                <Plus size={12} /> Add Feature
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 md:flex md:justify-end">
            <button 
              disabled={loading}
              type="submit"
              className="w-full md:w-auto px-10 py-4 bg-brand text-white rounded-2xl text-[13px] font-black uppercase tracking-[2px] shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Processing...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Publish Product
                </>
              )}
            </button>
          </div>
        </form>
        ) : (
          <div className="flex-1 overflow-y-auto p-6">
            {products.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                <Package size={48} strokeWidth={1} />
                <p className="font-bold">No products found in Firestore</p>
                <button 
                  onClick={() => setActiveTab('add')}
                  className="px-6 py-2 bg-brand text-white rounded-lg text-[10px] font-black uppercase tracking-widest"
                >
                  Add Your First Product
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="group flex items-center gap-4 p-4 bg-gray-50 border border-gray-100 rounded-3xl hover:bg-white hover:shadow-xl hover:shadow-brand/5 hover:border-brand/20 transition-all">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-200 flex-shrink-0">
                       <img src={product.img} alt={product.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-xs font-black text-gray-900 truncate uppercase tracking-tighter">{product.title}</p>
                       <p className="text-[10px] font-bold text-gray-400 mt-0.5">{product.category} • {product.subCategory}</p>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                       <button 
                         onClick={() => handleDelete(product.id)}
                         className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                         title="Delete Product"
                       >
                         <Trash size={18} />
                       </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
