import React from "react";
import {Badge as BadgeInterface} from "../types"

const Badge=({badgeName,backgroundColor,textColor}:BadgeInterface)=>{
    return(
        <div className={"badge text16 bold"} style={{backgroundColor,color:textColor}} >
            {badgeName}
        </div>
    )
}
export default Badge
