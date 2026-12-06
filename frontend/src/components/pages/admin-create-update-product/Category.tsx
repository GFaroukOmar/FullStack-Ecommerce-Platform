import React, { useState, useEffect } from "react";
import axios from "axios";
import { backendApiUrl, generateRandomId } from "../../../utils";
import { createCategory as apiCreateCategory, getAllCategories, deleteCategory as apiDeleteCategory, getAllMedia, MediaListResponse } from "../../../api";
import MediaSelector from "../../../components/MediaSelector"; // Adjust path as needed

interface Category {
  category_id: number;
  category_name: string;
  
  parent_id: number | null;
  media_id: number | null;
  subcategories?: Category[];
  isNew?: boolean;
}



export default function CategoryManagerPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const [media, setMedia] = useState<MediaListResponse[]>([]); // You'll need to fetch media data

  const fetchCategories = async () => {
    try {
      const data = await getAllCategories();
      setCategories(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCategories();
    getAllMedia().then((media)=>{
      setMedia(media)
    }).catch(console.error);
  }, []);

  // ---------------- Create / Update / Delete ---------------- //

  const createCategory = async (cat: Category) => {
    try {
      await apiCreateCategory({
        categoryName: cat.category_name,
        mediaId: cat.media_id  ,
        parentId: cat.parent_id || undefined
      });
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const updateCategory = async (cat: Category) => {
    if (!cat.category_id) return;
    try {
      await axios.put(`${backendApiUrl}/categories/${cat.category_id}`, {
        categoryName: cat.category_name,
        mediaId: cat.media_id || undefined,
        parentId: cat.parent_id || null,
      });
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteCategory = async (id: number) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await apiDeleteCategory(id);
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- Row Actions ---------------- //

  const handleAddNew = () => {
    const newRow: Category = { category_id: generateRandomId(), category_name: "", parent_id: null, isNew: true ,media_id:null};
    setCategories((prev) => [newRow, ...prev]);
    setEditingId(newRow.category_id);
  };

  const handleSave = (cat: Category) => {
    if (!cat.category_name.trim()) {
      setValidationErrors({ [cat.category_id || "new"]: "Category name can't be empty" });
      return;
    }

    if (cat.isNew) {
      createCategory(cat);
    } else {
      updateCategory(cat);
    }

    setValidationErrors({});
    setEditingId(null);
  };

  const handleCancel = (cat: Category) => {
    if (cat.isNew) {
      setCategories((prev) => prev.filter((c) => c !== cat));
    }
    setEditingId(null);
    setValidationErrors({});
  };

  const topLevelCategories = categories.filter((c) => !c.parent_id && !c.isNew);

  // ---------------- Render ---------------- //

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Category Manager</h2>
          <p className="text-gray-600 mt-1">Manage your product categories and subcategories</p>
        </div>
        <button
          onClick={handleAddNew}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <span>+</span>
          Create Category
        </button>
      </div>

      {/* Categories Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Parent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Media
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {categories.map((cat) => (
                <React.Fragment key={cat.category_id || "new"}>
                  {/* Main Category Row */}
                  <tr className={cat.isNew ? "bg-blue-50" : "hover:bg-gray-50"}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {cat.category_id || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {editingId === (cat.category_id ?? -1) ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={cat.category_name}
                            onChange={(e) =>
                              setCategories((prev) =>
                                prev.map((c) => (c === cat ? { ...c, category_name: e.target.value } : c))
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Category name"
                          />
                          {validationErrors[cat.category_id || "new"] && (
                            <div className="text-red-600 text-xs flex items-center gap-1">
                              <span>⚠</span>
                              {validationErrors[cat.category_id || "new"]}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="font-medium">{cat.category_name}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {editingId === (cat.category_id ?? -1) ? (
                        <select
                          value={cat.parent_id || ""}
                          onChange={(e) =>
                            setCategories((prev) =>
                              prev.map((c) =>
                                c === cat ? { ...c, parent_id: e.target.value ? Number(e.target.value) : null } : c
                              )
                            )
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">None</option>
                          {topLevelCategories
                            .filter((p) => p.category_id !== cat.category_id)
                            .map((p) => (
                              <option key={p.category_id} value={p.category_id}>
                                {p.category_name}
                              </option>
                            ))}
                        </select>
                      ) : (
                        cat.parent_id 
                          ? categories.find((p) => p.category_id === cat.parent_id)?.category_name 
                          : <span className="text-gray-400">(No parent)</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {editingId === (cat.category_id ?? -1) ? (
                        <MediaSelector
                          loading={false}
                          singular
                          mediaList={media}
                          selectedIds={cat.media_id ? [cat.media_id] : []}
                          onChangeSelected={(ids: number[]) => {
                            setCategories((prev) =>
                              prev.map((c) => (c === cat ? { ...c, media_id: ids[0] } : c))
                            );
                          }}
                        />
                      ) : (
                        cat.media_id ? (
                          <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                            Media #{cat.media_id}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      {editingId === (cat.category_id ?? -1) ? (
                        <>
                          <button
                            onClick={() => handleSave(cat)}
                            className="text-green-600 hover:text-green-900 bg-green-50 hover:bg-green-100 px-3 py-1 rounded-md transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => handleCancel(cat)}
                            className="text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-3 py-1 rounded-md transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => setEditingId(cat.category_id ?? -1)}
                            className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-md transition-colors"
                          >
                            Edit
                          </button>
                          {!cat.isNew && (
                            <button
                              onClick={() => deleteCategory(cat.category_id!)}
                              className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors"
                            >
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>

                  {/* Subcategories */}
                  {cat.subcategories?.map((sub) => (
                    <tr key={sub.category_id} className="hover:bg-gray-50 bg-gray-25">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {sub.category_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {editingId === sub.category_id ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={sub.category_name}
                              onChange={(e) =>
                                setCategories((prev) =>
                                  prev.map((c) =>
                                    c === cat
                                      ? {
                                          ...c,
                                          subcategories: c.subcategories?.map((sc) =>
                                            sc.category_id === sub.category_id
                                              ? { ...sc, category_name: e.target.value }
                                              : sc
                                          ),
                                        }
                                      : c
                                  )
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              placeholder="Subcategory name"
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400">↳</span>
                            <span>{sub.category_name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {cat.category_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {editingId === sub.category_id ? (
                          <MediaSelector
                            loading={false}
                            singular
                            mediaList={media}
                            selectedIds={sub.media_id ? [sub.media_id] : []}
                            onChangeSelected={(ids: number[]) => {
                              setCategories((prev) =>
                                prev.map((c) =>
                                  c === cat
                                    ? {
                                        ...c,
                                        subcategories: c.subcategories?.map((sc) =>
                                          sc.category_id === sub.category_id
                                            ? { ...sc, media_id: ids[0] }
                                            : sc
                                        ),
                                      }
                                    : c
                                )
                              );
                            }}
                          />
                        ) : (
                          sub.media_id ? (
                            <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Media #{sub.media_id}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        {editingId === sub.category_id ? (
                          <>
                            <button
                              onClick={() => handleSave(sub)}
                              className="text-green-600 hover:text-green-900 bg-green-50 hover:bg-green-100 px-3 py-1 rounded-md transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => handleCancel(sub)}
                              className="text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-3 py-1 rounded-md transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => setEditingId(sub.category_id)}
                              className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-md transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteCategory(sub.category_id)}
                              className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <div className="text-gray-400 text-6xl mb-4">📁</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No categories yet</h3>
          <p className="text-gray-500 mb-4">Get started by creating your first category</p>
          <button
            onClick={handleAddNew}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <span>+</span>
            Create Category
          </button>
        </div>
      )}
    </div>
  );
}