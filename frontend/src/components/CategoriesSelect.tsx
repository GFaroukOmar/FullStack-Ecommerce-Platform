import {Category} from "../types";
import React, {useEffect, useState} from "react";

import {TreeSelect, TreeSelectChangeEvent, TreeSelectSelectionKeysType} from "primereact/treeselect";

interface Props {
    categories: Category[];
    selectedCategories: Category[];
    setSelectedCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const CategorySelector = ({categories, selectedCategories, setSelectedCategories}: Props) => {
    const selectedIds = new Set(selectedCategories.map(c => c.category_id));

    const handleToggle = (category: Category) => {
        setSelectedCategories(prev =>
            prev.some(c => c.category_id === category.category_id)
                ? prev.filter(c => c.category_id !== category.category_id)
                : [...prev, category]
        );
    };

    return (
        <div>
            {categories.map(parent => (
                <div key={parent.category_id}>
                    <label>
                        <input
                            type="checkbox"
                            checked={selectedIds.has(parent.category_id)}
                            onChange={() => handleToggle(parent)}
                        />
                        {parent.category_name}
                    </label>

                    {parent.subcategories.map(child => (
                        <div key={child.category_id} style={{ marginLeft: '20px' }}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={selectedIds.has(child.category_id)}
                                    onChange={() => handleToggle(child)}
                                />
                                {child.category_name}
                            </label>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
};

const CategoryTreeSelect = ({ categories, selectedCategories, setSelectedCategories,className}:Props & {className?:string}) => {
    const [treeData, setTreeData] = useState<{ key: string; label: string; children?: { key: string; label: string }[] }[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<TreeSelectSelectionKeysType |TreeSelectSelectionKeysType[] |string>({});

    // Update treeData when categories change
    useEffect(() => {
        const formattedData = categories.map(parent => ({
            key: parent.category_id.toString(),
            label: parent.category_name,
            children: parent.subcategories.length > 0 ? parent.subcategories.map(child => ({
                key: child.category_id.toString(),
                label: child.category_name
            })) : undefined
        }));
        setTreeData(formattedData);
    }, [categories]);

    // Sync selected categories with TreeSelect
    useEffect(() => {
        const updatedKeys = selectedCategories.reduce((acc, category) => {
            acc[category.category_id.toString()] = true;
            return acc;
        }, {} as { [key: string]: boolean });

        setSelectedKeys(updatedKeys);
    }, [selectedCategories]);


    const handleChange = (e: TreeSelectChangeEvent) => {

        const selectedValues = e.value || {};
        const selectedIds = Object.keys(selectedValues).map(key => parseInt(key, 10));
        setSelectedKeys(selectedValues);

        // Ensure independent selection of parent and child categories
        const updatedSelection = categories.flatMap(parent => {
            const selectedSubcategories = parent.subcategories.filter(subCat => selectedIds.includes(subCat.category_id));
            return selectedIds.includes(parent.category_id) ? [parent, ...selectedSubcategories] : selectedSubcategories;
        });

        setSelectedCategories(updatedSelection);
    };

    return (
        <div className="card flex justify-content-center">
            <TreeSelect
                value={selectedKeys}
                onChange={handleChange}
                options={treeData}
                selectionMode="multiple"
                className={`md:w-20rem w-full ${className}`}
                placeholder="Select Categories"
            />
        </div>
    );
};


export  {CategorySelector,CategoryTreeSelect}