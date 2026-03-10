import React from 'react'
import { Grid, Typography, Box } from '@mui/material'
import { OutfitCard } from './OutfitCard'

interface Outfit {
    name: string
    description?: string
    items: Array<{ name: string; category: string }>
    occasion?: string
}

interface OutfitListProps {
    outfits: Outfit[]
    onSave: (index: number) => void
    onLike: (index: number) => void
    onDislike: (index: number) => void
}

export const OutfitList: React.FC<OutfitListProps> = ({
    outfits,
    onSave,
    onLike,
    onDislike,
}) => {
    if (outfits.length === 0) {
        return (
            <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body1" color="text.secondary">
                    Сгенерированные образы появятся здесь
                </Typography>
            </Box>
        )
    }

    return (
        <Grid container spacing={3}>
            {outfits.map((outfit, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                    <OutfitCard
                        outfit={outfit}
                        index={index}
                        onSave={onSave}
                        onLike={onLike}
                        onDislike={onDislike}
                    />
                </Grid>
            ))}
        </Grid>
    )
}
