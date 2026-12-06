import React, {useCallback, useEffect, useState} from 'react';
import {CancelIcon} from "./Icons";
import {generateRandomId} from "../utils";


export interface Region {
    id: number;
    name: string;
    subregions: Subregion[];
}

export interface Subregion {
    id: number;
    name: string;
    countries: Country[];
}

export interface Country {
    id: number;
    iso2: string;
    name: string;
}

export interface State {
    id: string;
    name: string;
    iso2: string;
}

export interface City {
    id: string;
    name: string;
    latitude: string;
    longitude: string;
}

export interface TreeNode {
    id: string;
    label: string;
    children?: TreeNode[];
    [key: string]: any; // Allow additional properties
}

export interface TreeSelectProps {
    data: TreeNode[];
    setSelectedNodes: React.Dispatch<React.SetStateAction<TreeNode[]>>;
    selectedNodes:TreeNode[]
    autoSelectChildren?: boolean;
    onSelect?: (selected: TreeNode | TreeNode[]) => void;
    onExpand?: (expandedNodes: (string)[], node?: TreeNode) => void;
    onCollapse?:(expandedNodes: (string)[], node?: TreeNode) => void;
    multiple?: boolean;
    expandedNodes?: (string)[];
    placeholder?: string;
    selectedItems?: (string)[];
    disabled?: boolean;
    maxDisplayItems?: number;
    includePath?: boolean; // New prop to control whether to include full path
}

const CustomTreeSelect: React.FC<TreeSelectProps> = ({data, onSelect, onExpand,
                                                   multiple = false,
                                                         onCollapse,
                                                   expandedNodes: propExpandedNodes = [],
                                                   placeholder = "Select...",
                                                   disabled = false,
                                                   maxDisplayItems = 3,
                                                         setSelectedNodes,
                                                    selectedNodes,
                                                   includePath = false ,// Default to false for backward compatibility
                                                    autoSelectChildren=true
                                               }) => {
    const [internalExpandedNodes, setInternalExpandedNodes] = useState<(string)[]>(propExpandedNodes);

    const [openTree, setOpenTree] = useState(false)
    const getAllNodeIds = useCallback((nodes: TreeNode[], ids: (string )[] = []): (string)[] => {
        nodes.forEach(node => {
            ids.push(node.id);
            if (node.children) {
                getAllNodeIds(node.children, ids);
            }
        });
        return ids;
    }, []);

    const allNodeIds = React.useMemo(() => getAllNodeIds(data), [data, getAllNodeIds]);

    const getAllChildIds = useCallback((node: TreeNode): (string)[] => {
        const childIds: (string )[] = [];
        const collectChildIds = (currentNode: TreeNode) => {
            if (currentNode.children) {
                currentNode.children.forEach(child => {
                    childIds.push(child.id);
                    collectChildIds(child);
                });
            }
        };
        collectChildIds(node);
        return childIds;
    }, []);

    const getParentIds = useCallback((nodeId: string ): (string )[] => {
        const parents: (string)[] = [];

        const findParents = (nodes: TreeNode[], targetId: string ): boolean => {
            for (const node of nodes) {
                if (node.id === targetId) return true;
                if (node.children) {
                    if (findParents(node.children, targetId)) {
                        parents.unshift(node.id);
                        return true;
                    }
                }
            }
            return false;
        };

        findParents(data, nodeId);
        return parents;
    }, [data]);

    // Get full path for a node (grandparentId-parentId-childId)
    const getNodePath = useCallback((nodeId: string ): string => {
        const parents = getParentIds(nodeId);
        return [...parents, nodeId].join('-');
    }, [getParentIds]);
    useEffect(() => {
        // Convert path strings to IDs if includePath is true
        const processedPropExpandedNodes = propExpandedNodes.map(id =>
            includePath && typeof id === 'string' ? id.split('-').pop()! : id
        );

        const validExpandedNodes = processedPropExpandedNodes.filter(id => allNodeIds.includes(id));
        const nodesToExpand = new Set<(string )>(validExpandedNodes);

        validExpandedNodes.forEach(nodeId => {
            const parentIds = getParentIds(nodeId);
            parentIds.forEach(parentId => nodesToExpand.add(parentId));
        });

        const newExpandedNodes = Array.from(nodesToExpand);
        setInternalExpandedNodes(newExpandedNodes);

        if (newExpandedNodes.length !== processedPropExpandedNodes.length && onExpand) {

            onExpand(includePath ? newExpandedNodes.map(id => getNodePath(id)) : newExpandedNodes);
        }
    }, [includePath]);
    useEffect(() => {
        if (!multiple || !autoSelectChildren) return;

        const allFlattenedNodes = data.flatMap(root => flattenNodes(root));
        const findNodeById = (id: string) => allFlattenedNodes.find(n => n.id === id)!;

        let newSelected = [...selectedNodes];
        const selectedIds = new Set(newSelected.map(n => n.id));

        for (const node of allFlattenedNodes) {
            if (!selectedIds.has(node.id)) continue;

            // If this selected node has children, ensure they're selected too
            if (node.children && node.children.length > 0) {
                const childIds = getAllChildIds(node);
                for (const childId of childIds) {
                    if (!selectedIds.has(childId)) {
                        const childNode = findNodeById(childId);
                        newSelected.push(childNode);
                        selectedIds.add(childId);
                    }
                }
            }
        }

        setSelectedNodes(newSelected);

        const valueToReturn = includePath
            ? newSelected.map(n => ({ ...n, id: getNodePath(n.id) }))
            : newSelected;

        onSelect && onSelect(multiple ? valueToReturn : valueToReturn[0]);
    }, [data]);



    const toggleNode = (node: TreeNode) => {
        setInternalExpandedNodes(prev => {
            const isExpanding = !prev.includes(node.id);
            let newExpandedNodes: (string)[];

            if (isExpanding) {
                const parentIds = getParentIds(node.id);
                newExpandedNodes = Array.from(new Set([...prev, node.id, ...parentIds]));
                if (onExpand) {
                    onExpand(
                        includePath ? newExpandedNodes.map(id => getNodePath(id)) : newExpandedNodes,
                        node
                    );
                }
            } else {
                const childIds = getAllChildIds(node);
                newExpandedNodes = prev.filter(id =>
                    id !== node.id && !childIds.includes(id)
                );
                if (onCollapse) {
                    onCollapse(
                        includePath ? newExpandedNodes.map(id => getNodePath(id)) : newExpandedNodes,
                        node
                    );
                }
            }



            return newExpandedNodes;
        });
    };
    const handleSelect = (node: TreeNode) => {
        let newSelected: TreeNode[] = [...selectedNodes];
        const nodeIsSelected = selectedNodes.some(n => n.id === node.id);

        const allFlattenedNodes = data.flatMap(root => flattenNodes(root));

        const findNodeById = (id: string) => allFlattenedNodes.find(n => n.id === id)!;

        if (multiple) {
            if (nodeIsSelected) {
                // Unselecting
                newSelected = newSelected.filter(n => n.id !== node.id);

                if (autoSelectChildren) {
                    // Unselect all children
                    const childIds = getAllChildIds(node);
                    newSelected = newSelected.filter(n => !childIds.includes(n.id));
                }

                if (autoSelectChildren) {
                    // Unselect parent if any of its children are unselected
                    const parentIds = getParentIds(node.id);
                    parentIds.forEach(parentId => {
                        const parentNode = findNodeById(parentId);
                        const allChildIds = getAllChildIds(parentNode);
                        const selectedChildIds = newSelected.map(n => n.id);
                        const allSelected = allChildIds.every(id => selectedChildIds.includes(id));

                        if (!allSelected) {
                            newSelected = newSelected.filter(n => n.id !== parentId);
                        }
                    });
                }
            } else {
                // Selecting
                newSelected.push(node);

                if (autoSelectChildren) {
                    const childIds = getAllChildIds(node);
                    const newChildren = childIds
                        .map(id => findNodeById(id))
                        .filter(child => !newSelected.some(n => n.id === child.id));

                    newSelected.push(...newChildren);
                }

                if (autoSelectChildren) {
                    // If all siblings are selected, select parent
                    const parentIds = getParentIds(node.id);
                    parentIds.forEach(parentId => {
                        const parentNode = findNodeById(parentId);
                        const allChildIds = getAllChildIds(parentNode);
                        const selectedChildIds = newSelected.map(n => n.id);
                        const allSelected = allChildIds.every(id => selectedChildIds.includes(id));

                        if (allSelected && !newSelected.some(n => n.id === parentId)) {
                            newSelected.push(parentNode);
                        }
                    });
                }
            }

            const valueToReturn = includePath
                ? newSelected.map(n => ({ ...n, id: getNodePath(n.id) }))
                : newSelected;

            setSelectedNodes(newSelected);
            onSelect && onSelect(valueToReturn);
        } else {
            const valueToReturn = includePath
                ? { ...node, id: getNodePath(node.id) }
                : node;
            setSelectedNodes([node]);
            onSelect && onSelect(valueToReturn);
        }
    };
    const isNodeExpanded = (nodeId: string ) => internalExpandedNodes.includes(nodeId);
    const isNodeSelected = (nodeId: string ) => selectedNodes.find(node=>node.id==nodeId);

    const renderNode = (node: TreeNode, level: number = 0) => {
        const hasChildren = node.children && node.children.length > 0;
        const isExpanded = isNodeExpanded(node.id);
        const isSelected = !!isNodeSelected(node.id);

        return (
            <div key={generateRandomId()} className="tree-node" style={{ marginLeft:`${level * 20}px` }}>
                <div className="node-content">
                    {hasChildren && (
                        <span
                            className="toggle-icon"
                            onClick={() => toggleNode(node)}
                            aria-expanded={isExpanded}
                        >
                            {isExpanded ? '▼' : '►'}
                        </span>
                    )}
                    <input
                        type={multiple ? "checkbox" : "radio"}
                        checked={isSelected}
                        onChange={() => handleSelect(node)}
                        disabled={disabled}
                    />
                    <span
                        className={`node-label ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleSelect(node)}
                    >
                        {node.label}
                    </span>
                </div>
                {hasChildren && isExpanded && (
                    <div className="children">
                        {node.children?.map(child => renderNode(child, level + 1))}
                    </div>
                )}
            </div>
        );
    };

    const flattenNodes = (node: TreeNode, nodes: TreeNode[] = []): TreeNode[] => {
        nodes.push(node);
        if (node.children) {
            node.children.forEach(child => flattenNodes(child, nodes));
        }
        return nodes;
    };

    return (
        <div className={`tree-select ${disabled ? 'disabled' : ''}`}>
            <div className="selected-summary" onClick={() => setOpenTree(!openTree)}>
                <div className={`toggling-arrow ${openTree && "active"}`}>►</div>
                {selectedNodes.length > 0 ? (
                    multiple ? (
                        <div className="selected-items">
                            {(() => {
                                const allNodes = data.flatMap(node => flattenNodes(node));
                                const selectedIds = new Set(selectedNodes.map(n => n.id));

                                const shouldDisplayNode = (node: TreeNode) => {
                                    if (!selectedIds.has(node.id)) return false;

                                    let currentId = node.id;
                                    while (true) {
                                        const parent = allNodes.find(n =>
                                            n.children?.some(child => child.id === currentId)
                                        );
                                        if (!parent) break;
                                        if (selectedIds.has(parent.id)) return false;
                                        currentId = parent.id;
                                    }

                                    return true;
                                };



                                const nodesToDisplay = allNodes.filter(shouldDisplayNode);
                                const filteredSelected = nodesToDisplay.slice(0, maxDisplayItems);

                                return (
                                    <>
                                        {filteredSelected.map(node => (
                                            <span key={generateRandomId()} className="selected-tag">
                                    {node.label}
                                                <span
                                                    className="remove-tag"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const newSelected = selectedNodes.filter(n => n.id !== node.id);
                                                        setSelectedNodes(newSelected);
                                                        const valueToReturn = includePath
                                                            ? newSelected.map(n => ({ ...n, id: getNodePath(n.id) }))
                                                            : newSelected;
                                                        onSelect && onSelect(multiple ? valueToReturn : valueToReturn[0]);
                                                    }}
                                                >
                                        <CancelIcon />
                                    </span>
                                </span>
                                        ))}
                                        {nodesToDisplay.length > maxDisplayItems && (
                                            <span className="more-count selected-tag">+{nodesToDisplay.length - maxDisplayItems} more</span>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    ) : (
                        includePath
                            ? getNodePath(selectedNodes[0].id)
                            : data.flatMap(node => flattenNodes(node)).find(node => node.id === selectedNodes[0].id)?.label
                    )
                ) : (
                    <p className={"placeholder"}>{placeholder}</p>
                )}
            </div>


            <div className={`tree-container ${openTree && "active"}`}>
                {data.length > 0 ? (
                    data.map(node => renderNode(node))
                ) : (
                    <div className="no-results">No data available</div>
                )}
            </div>
        </div>
    );
};

export default CustomTreeSelect;